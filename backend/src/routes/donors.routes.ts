import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db';
import { authenticate, authorize } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/asyncHandler';
import { logAudit } from '../utils/audit';

const router = Router();

router.get(
  '/me/dashboard',
  authenticate,
  authorize('DONOR'),
  asyncHandler(async (req, res) => {
    const profileRes = await query(
      `SELECT dp.*, ve.next_eligible_date, ve.is_eligible_now,
              u.full_name, u.email, u.phone
       FROM donor_profiles dp
       JOIN users u ON u.id = dp.user_id
       JOIN v_donor_eligibility ve ON ve.donor_id = dp.id
       WHERE dp.user_id = $1`,
      [req.user!.id]
    );
    const profile = profileRes.rows[0];
    if (!profile) {
      throw new AppError('Không tìm thấy hồ sơ người hiến máu', 404);
    }

    const appointmentsRes = await query(
      `SELECT a.*, c.title AS campaign_title, c.location_name, c.address
       FROM appointments a
       JOIN campaigns c ON c.id = a.campaign_id
       WHERE a.donor_id = $1
       ORDER BY a.scheduled_at DESC`,
      [profile.id]
    );

    const donationsRes = await query(
      `SELECT d.*, c.title AS campaign_title, c.location_name,
              lt.confirmed_blood_type, lt.hiv_status, lt.hbv_status, lt.hcv_status,
              lt.syphilis_status, lt.malaria_status, lt.is_safe_for_use, lt.tested_at,
              hs.hemoglobin_g_dl, hs.systolic_bp, hs.diastolic_bp, hs.weight_kg
       FROM donations d
       JOIN campaigns c ON c.id = d.campaign_id
       LEFT JOIN lab_tests lt ON lt.donation_id = d.id
       LEFT JOIN health_screenings hs ON hs.id = d.screening_id
       WHERE d.donor_id = $1
       ORDER BY d.donated_at DESC`,
      [profile.id]
    );

    res.json({
      profile,
      appointments: appointmentsRes.rows,
      donations: donationsRes.rows,
    });
  })
);

router.post(
  '/me/appointments',
  authenticate,
  authorize('DONOR'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      campaignId: z.string().uuid(),
      scheduledAt: z.string(),
      timeSlot: z.string().min(3),
      notes: z.string().optional(),
    });
    const data = schema.parse(req.body);

    const donorRes = await query<{ id: string }>(
      'SELECT id FROM donor_profiles WHERE user_id = $1',
      [req.user!.id]
    );
    const donor = donorRes.rows[0];
    if (!donor) {
      throw new AppError('Không tìm thấy hồ sơ người hiến máu', 404);
    }

    const campRes = await query<{ status: string }>(
      'SELECT status FROM campaigns WHERE id = $1',
      [data.campaignId]
    );
    const camp = campRes.rows[0];
    if (!camp || !['ACTIVE', 'UPCOMING'].includes(camp.status)) {
      throw new AppError('Chiến dịch không mở đăng ký', 400);
    }

    // Trigger trg_check_donor_eligibility automatically validates 84-day rule & deferrals
    const inserted = await query(
      `INSERT INTO appointments (donor_id, campaign_id, scheduled_at, time_slot, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [donor.id, data.campaignId, data.scheduledAt, data.timeSlot, data.notes ?? null]
    );

    await logAudit({
      userId: req.user!.id,
      action: 'APPOINTMENT_BOOKED',
      entityType: 'appointments',
      entityId: inserted.rows[0].id,
      details: { campaignId: data.campaignId, timeSlot: data.timeSlot },
    });

    res.status(201).json({ appointment: inserted.rows[0] });
  })
);

router.delete(
  '/me/appointments/:id',
  authenticate,
  authorize('DONOR'),
  asyncHandler(async (req, res) => {
    const donorRes = await query<{ id: string }>(
      'SELECT id FROM donor_profiles WHERE user_id = $1',
      [req.user!.id]
    );
    const donor = donorRes.rows[0];
    if (!donor) throw new AppError('Không tìm thấy hồ sơ người hiến máu', 404);

    const updated = await query(
      `UPDATE appointments
       SET status = 'CANCELLED'
       WHERE id = $1 AND donor_id = $2 AND status = 'SCHEDULED'
       RETURNING *`,
      [req.params.id, donor.id]
    );
    if (!updated.rows[0]) {
      throw new AppError('Không thể hủy lịch hẹn này', 400);
    }

    res.json({ appointment: updated.rows[0] });
  })
);

router.get(
  '/',
  authenticate,
  authorize('MEDICAL_STAFF', 'INVENTORY_STAFF', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const search = (req.query.search as string | undefined)?.trim() || '';
    const bloodType = (req.query.bloodType as string | undefined) || '';
    const province = (req.query.province as string | undefined)?.trim() || '';
    const eligibleOnly = req.query.eligibleOnly === 'true';
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(500, Math.max(1, Number(req.query.limit || 50) || 50));
    const offset = (page - 1) * limit;

    const params: unknown[] = [];
    const conditions: string[] = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR dp.national_id ILIKE $${params.length} OR u.phone ILIKE $${params.length} OR COALESCE(dp.address, '') ILIKE $${params.length})`
      );
    }
    if (bloodType) {
      params.push(bloodType);
      conditions.push(`dp.blood_type = $${params.length}`);
    }
    if (province) {
      params.push(`%${province}%`);
      conditions.push(`COALESCE(dp.address, '') ILIKE $${params.length}`);
    }
    if (eligibleOnly) {
      conditions.push(`ve.is_eligible_now = TRUE`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await query<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM donor_profiles dp
       JOIN users u ON u.id = dp.user_id
       JOIN v_donor_eligibility ve ON ve.donor_id = dp.id
       ${where}`,
      params
    );
    const total = countRes.rows[0]?.total ?? 0;

    const dataParams = [...params, limit, offset];
    const result = await query(
      `SELECT dp.*, u.full_name, u.email, u.phone,
              ve.next_eligible_date, ve.is_eligible_now
       FROM donor_profiles dp
       JOIN users u ON u.id = dp.user_id
       JOIN v_donor_eligibility ve ON ve.donor_id = dp.id
       ${where}
       ORDER BY dp.created_at DESC, u.full_name ASC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      dataParams
    );

    res.json({
      donors: result.rows,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  })
);

export default router;
