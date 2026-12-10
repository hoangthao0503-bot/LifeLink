import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../db';
import { authenticate, authorize } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/asyncHandler';
import { logAudit } from '../utils/audit';

const router = Router();

router.use(authenticate, authorize('MEDICAL_STAFF', 'ADMIN'));

router.get(
  '/appointments',
  asyncHandler(async (req, res) => {
    const status = req.query.status as string | undefined;
    const campaignId = req.query.campaignId as string | undefined;
    const params: unknown[] = [];
    const conditions: string[] = [];

    if (status) {
      params.push(status);
      conditions.push(`a.status = $${params.length}`);
    }
    if (campaignId) {
      params.push(campaignId);
      conditions.push(`a.campaign_id = $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT a.*,
              u.full_name AS donor_name, u.phone AS donor_phone,
              dp.national_id, dp.blood_type, dp.date_of_birth, dp.gender, dp.total_donations,
              c.title AS campaign_title, c.location_name,
              hs.id AS screening_id, hs.result AS screening_result,
              hs.hemoglobin_g_dl, hs.systolic_bp, hs.diastolic_bp, hs.weight_kg AS screened_weight
       FROM appointments a
       JOIN donor_profiles dp ON dp.id = a.donor_id
       JOIN users u ON u.id = dp.user_id
       JOIN campaigns c ON c.id = a.campaign_id
       LEFT JOIN health_screenings hs ON hs.appointment_id = a.id
       ${where}
       ORDER BY a.scheduled_at DESC`,
      params
    );

    res.json({ appointments: result.rows });
  })
);

router.patch(
  '/appointments/:id/checkin',
  asyncHandler(async (req, res) => {
    const result = await query(
      `UPDATE appointments
       SET status = 'CHECKED_IN'
       WHERE id = $1 AND status = 'SCHEDULED'
       RETURNING *`,
      [req.params.id]
    );
    if (!result.rows[0]) {
      throw new AppError('Chỉ có thể check-in lịch hẹn đang ở trạng thái SCHEDULED', 400);
    }
    res.json({ appointment: result.rows[0] });
  })
);

router.post(
  '/screenings',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      appointmentId: z.string().uuid(),
      weightKg: z.coerce.number().min(30).max(250),
      heightCm: z.coerce.number().min(100).max(230).optional(),
      temperatureC: z.coerce.number().min(34).max(42),
      systolicBp: z.coerce.number().int().min(60).max(250),
      diastolicBp: z.coerce.number().int().min(40).max(150),
      heartRate: z.coerce.number().int().min(40).max(180),
      hemoglobinGDl: z.coerce.number().min(5).max(22),
      questionnaireOk: z.boolean().default(true),
      result: z.enum(['PASSED', 'TEMPORARY_DEFER', 'PERMANENT_DEFER']),
      deferralDays: z.coerce.number().int().min(0).default(0),
      notes: z.string().optional(),
    });
    const data = schema.parse(req.body);

    const screening = await withTransaction(async (client) => {
      const apptRes = await client.query<{ id: string; donor_id: string; status: string }>(
        'SELECT id, donor_id, status FROM appointments WHERE id = $1 FOR UPDATE',
        [data.appointmentId]
      );
      const appt = apptRes.rows[0];
      if (!appt) throw new AppError('Không tìm thấy lịch hẹn', 404);
      if (!['SCHEDULED', 'CHECKED_IN'].includes(appt.status)) {
        throw new AppError('Lịch hẹn đã được khám sàng lọc hoặc đã kết thúc', 400);
      }

      const scrRes = await client.query(
        `INSERT INTO health_screenings
          (appointment_id, donor_id, staff_id, weight_kg, height_cm, temperature_c,
           systolic_bp, diastolic_bp, heart_rate, hemoglobin_g_dl, questionnaire_ok,
           result, deferral_days, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING *`,
        [
          appt.id,
          appt.donor_id,
          req.user!.id,
          data.weightKg,
          data.heightCm ?? null,
          data.temperatureC,
          data.systolicBp,
          data.diastolicBp,
          data.heartRate,
          data.hemoglobinGDl,
          data.questionnaireOk,
          data.result,
          data.deferralDays,
          data.notes ?? null,
        ]
      );

      const newApptStatus =
        data.result === 'PASSED' ? 'SCREENING_PASSED' : 'SCREENING_DEFERRED';
      await client.query(`UPDATE appointments SET status = $1 WHERE id = $2`, [
        newApptStatus,
        appt.id,
      ]);

      if (data.result === 'PERMANENT_DEFER') {
        await client.query(
          `UPDATE donor_profiles
           SET is_permanently_deferred = TRUE,
               deferral_reason = $1
           WHERE id = $2`,
          [data.notes || 'Không đạt khám sàng lọc vĩnh viễn', appt.donor_id]
        );
      } else if (data.result === 'TEMPORARY_DEFER' && data.deferralDays > 0) {
        await client.query(
          `UPDATE donor_profiles
           SET deferred_until = (CURRENT_DATE + ($1 || ' days')::interval)::date,
               deferral_reason = $2
           WHERE id = $3`,
          [data.deferralDays, data.notes || 'Tạm hoãn theo kết quả sàng lọc', appt.donor_id]
        );
      } else {
        await client.query(
          `UPDATE donor_profiles SET weight_kg = $1 WHERE id = $2`,
          [data.weightKg, appt.donor_id]
        );
      }

      await logAudit(
        {
          userId: req.user!.id,
          action: 'HEALTH_SCREENING_RECORDED',
          entityType: 'health_screenings',
          entityId: scrRes.rows[0].id,
          details: { result: data.result, donorId: appt.donor_id },
        },
        client
      );

      return scrRes.rows[0];
    });

    res.status(201).json({ screening });
  })
);

router.post(
  '/donations',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      appointmentId: z.string().uuid(),
      volumeMl: z.coerce.number().int().refine((v) => [250, 350, 450].includes(v), {
        message: 'Thể tích thu nhận phải là 250, 350 hoặc 450 ml',
      }),
      bagBarcode: z.string().min(4),
      componentType: z
        .enum(['WHOLE_BLOOD', 'RED_BLOOD_CELLS', 'PLASMA', 'PLATELETS'])
        .default('RED_BLOOD_CELLS'),
      storageLocation: z.string().default('Kho chính - Tủ lạnh A1'),
      reactionNotes: z.string().optional(),
    });
    const data = schema.parse(req.body);

    const shelfLifeDays: Record<string, number> = {
      WHOLE_BLOOD: 35,
      RED_BLOOD_CELLS: 42,
      PLASMA: 365,
      PLATELETS: 5,
    };

    const outcome = await withTransaction(async (client) => {
      const apptRes = await client.query<{
        id: string;
        donor_id: string;
        campaign_id: string;
        status: string;
      }>(
        'SELECT id, donor_id, campaign_id, status FROM appointments WHERE id = $1 FOR UPDATE',
        [data.appointmentId]
      );
      const appt = apptRes.rows[0];
      if (!appt) throw new AppError('Không tìm thấy lịch hẹn', 404);
      if (appt.status !== 'SCREENING_PASSED') {
        throw new AppError('Người hiến máu phải đạt khám sàng lọc trước khi thu nhận máu', 400);
      }

      const scrRes = await client.query<{ id: string }>(
        'SELECT id FROM health_screenings WHERE appointment_id = $1',
        [appt.id]
      );
      const screening = scrRes.rows[0];
      if (!screening) throw new AppError('Không tìm thấy phiếu khám sàng lọc', 404);

      const donorRes = await client.query<{ blood_type: string }>(
        'SELECT blood_type FROM donor_profiles WHERE id = $1',
        [appt.donor_id]
      );
      const bloodType = donorRes.rows[0]?.blood_type ?? 'UNKNOWN';

      const donationRes = await client.query(
        `INSERT INTO donations
          (appointment_id, screening_id, donor_id, campaign_id, collected_by, volume_ml, bag_barcode, reaction_notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          appt.id,
          screening.id,
          appt.donor_id,
          appt.campaign_id,
          req.user!.id,
          data.volumeMl,
          data.bagBarcode,
          data.reactionNotes ?? null,
        ]
      );
      const donation = donationRes.rows[0];

      const expiryDays = shelfLifeDays[data.componentType] ?? 35;
      const unitCode = `BAG-${data.bagBarcode}`;
      const unitRes = await client.query(
        `INSERT INTO blood_units
          (unit_code, donation_id, blood_type, component_type, volume_ml, collection_date, expiry_date, storage_location, status)
         VALUES ($1, $2, $3, $4, $5, CURRENT_DATE, (CURRENT_DATE + ($6 || ' days')::interval)::date, $7, 'QUARANTINE')
         RETURNING *`,
        [
          unitCode,
          donation.id,
          bloodType,
          data.componentType,
          data.volumeMl,
          expiryDays,
          data.storageLocation,
        ]
      );

      await logAudit(
        {
          userId: req.user!.id,
          action: 'DONATION_RECORDED',
          entityType: 'donations',
          entityId: donation.id,
          details: { bagBarcode: data.bagBarcode, volumeMl: data.volumeMl },
        },
        client
      );

      return { donation, bloodUnit: unitRes.rows[0] };
    });

    res.status(201).json(outcome);
  })
);

router.get(
  '/lab-queue',
  asyncHandler(async (_req, res) => {
    const result = await query(
      `SELECT d.id AS donation_id, d.bag_barcode, d.volume_ml, d.donated_at,
              u.full_name AS donor_name, dp.blood_type AS declared_blood_type,
              c.title AS campaign_title,
              bu.id AS unit_id, bu.unit_code, bu.component_type, bu.status AS unit_status,
              lt.id AS lab_test_id, lt.confirmed_blood_type, lt.hiv_status, lt.hbv_status,
              lt.hcv_status, lt.syphilis_status, lt.malaria_status, lt.is_safe_for_use, lt.tested_at
       FROM donations d
       JOIN donor_profiles dp ON dp.id = d.donor_id
       JOIN users u ON u.id = dp.user_id
       JOIN campaigns c ON c.id = d.campaign_id
       LEFT JOIN blood_units bu ON bu.donation_id = d.id
       LEFT JOIN lab_tests lt ON lt.donation_id = d.id
       ORDER BY
         CASE WHEN lt.id IS NULL THEN 0 ELSE 1 END,
         d.donated_at DESC`
    );
    res.json({ items: result.rows });
  })
);

router.post(
  '/lab-tests',
  asyncHandler(async (req, res) => {
    const statusEnum = z.enum(['PENDING', 'NEGATIVE', 'POSITIVE', 'INCONCLUSIVE']);
    const schema = z.object({
      donationId: z.string().uuid(),
      confirmedBloodType: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
      hivStatus: statusEnum,
      hbvStatus: statusEnum,
      hcvStatus: statusEnum,
      syphilisStatus: statusEnum,
      malariaStatus: statusEnum,
      notes: z.string().optional(),
    });
    const data = schema.parse(req.body);

    const labTest = await withTransaction(async (client) => {
      const existing = await client.query(
        'SELECT id FROM lab_tests WHERE donation_id = $1',
        [data.donationId]
      );

      let resRow;
      if (existing.rows[0]) {
        const updated = await client.query(
          `UPDATE lab_tests
           SET tested_by = $1,
               confirmed_blood_type = $2,
               hiv_status = $3,
               hbv_status = $4,
               hcv_status = $5,
               syphilis_status = $6,
               malaria_status = $7,
               notes = $8,
               tested_at = NOW()
           WHERE donation_id = $9
           RETURNING *`,
          [
            req.user!.id,
            data.confirmedBloodType,
            data.hivStatus,
            data.hbvStatus,
            data.hcvStatus,
            data.syphilisStatus,
            data.malariaStatus,
            data.notes ?? null,
            data.donationId,
          ]
        );
        resRow = updated.rows[0];
      } else {
        const inserted = await client.query(
          `INSERT INTO lab_tests
            (donation_id, tested_by, confirmed_blood_type, hiv_status, hbv_status, hcv_status, syphilis_status, malaria_status, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING *`,
          [
            data.donationId,
            req.user!.id,
            data.confirmedBloodType,
            data.hivStatus,
            data.hbvStatus,
            data.hcvStatus,
            data.syphilisStatus,
            data.malariaStatus,
            data.notes ?? null,
          ]
        );
        resRow = inserted.rows[0];
      }

      await logAudit(
        {
          userId: req.user!.id,
          action: 'LAB_TEST_SUBMITTED',
          entityType: 'lab_tests',
          entityId: resRow.id,
          details: {
            donationId: data.donationId,
            confirmedBloodType: data.confirmedBloodType,
            isSafeForUse: resRow.is_safe_for_use,
          },
        },
        client
      );

      return resRow;
    });

    res.status(201).json({ labTest });
  })
);

export default router;
