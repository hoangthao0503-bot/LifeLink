import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db';
import { authenticate, authorize } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/asyncHandler';
import { logAudit } from '../utils/audit';

const router = Router();

router.use(authenticate, authorize('HOSPITAL', 'INVENTORY_STAFF', 'ADMIN'));

router.get(
  '/hospitals',
  authorize('INVENTORY_STAFF', 'ADMIN'),
  asyncHandler(async (_req, res) => {
    const result = await query(
      `SELECT id, hospital_code, hospital_name, address, contact_person, contact_phone, is_verified
       FROM hospitals
       ORDER BY hospital_name ASC`
    );
    res.json({ hospitals: result.rows });
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const params: unknown[] = [];
    let where = '';
    if (req.user!.role === 'HOSPITAL') {
      params.push(req.user!.id);
      where = 'WHERE h.user_id = $1';
    }

    const result = await query(
      `SELECT br.*,
              h.hospital_name, h.hospital_code, h.contact_phone,
              u.full_name AS reviewed_by_name
       FROM blood_requests br
       JOIN hospitals h ON h.id = br.hospital_id
       LEFT JOIN users u ON u.id = br.reviewed_by
       ${where}
       ORDER BY
         CASE br.status
           WHEN 'PENDING' THEN 0
           WHEN 'APPROVED' THEN 1
           WHEN 'PARTIALLY_FULFILLED' THEN 2
           ELSE 3
         END,
         CASE br.urgency WHEN 'EMERGENCY' THEN 0 WHEN 'URGENT' THEN 1 ELSE 2 END,
         br.needed_by ASC`,
      params
    );

    res.json({ requests: result.rows });
  })
);

router.post(
  '/',
  authorize('HOSPITAL', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      hospitalId: z.string().uuid().optional(),
      bloodType: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
      componentType: z
        .enum(['WHOLE_BLOOD', 'RED_BLOOD_CELLS', 'PLASMA', 'PLATELETS'])
        .default('RED_BLOOD_CELLS'),
      unitsRequested: z.coerce.number().int().min(1).max(100),
      urgency: z.enum(['ROUTINE', 'URGENT', 'EMERGENCY']).default('ROUTINE'),
      patientName: z.string().optional(),
      patientDiagnosis: z.string().optional(),
      neededBy: z.string(),
    });
    const data = schema.parse(req.body);

    let hospitalId = data.hospitalId;
    if (req.user!.role === 'HOSPITAL') {
      const hRes = await query<{ id: string }>(
        'SELECT id FROM hospitals WHERE user_id = $1',
        [req.user!.id]
      );
      if (!hRes.rows[0]) {
        throw new AppError('Không tìm thấy hồ sơ bệnh viện', 404);
      }
      hospitalId = hRes.rows[0].id;
    } else if (!hospitalId) {
      throw new AppError('Vui lòng chọn bệnh viện', 400);
    }

    const requestCode = `REQ-${Date.now().toString().slice(-6)}`;
    const inserted = await query(
      `INSERT INTO blood_requests
        (request_code, hospital_id, blood_type, component_type, units_requested, urgency, patient_name, patient_diagnosis, needed_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        requestCode,
        hospitalId,
        data.bloodType,
        data.componentType,
        data.unitsRequested,
        data.urgency,
        data.patientName ?? null,
        data.patientDiagnosis ?? null,
        data.neededBy,
      ]
    );

    await logAudit({
      userId: req.user!.id,
      action: 'BLOOD_REQUEST_CREATED',
      entityType: 'blood_requests',
      entityId: inserted.rows[0].id,
      details: {
        requestCode,
        bloodType: data.bloodType,
        unitsRequested: data.unitsRequested,
        urgency: data.urgency,
      },
    });

    res.status(201).json({ request: inserted.rows[0] });
  })
);

router.get(
  '/:id/units',
  asyncHandler(async (req, res) => {
    const result = await query(
      `SELECT id, unit_code, blood_type, component_type, volume_ml, collection_date, expiry_date, status
       FROM blood_units
       WHERE reserved_request_id = $1
       ORDER BY expiry_date ASC`,
      [req.params.id]
    );
    res.json({ units: result.rows });
  })
);

router.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      status: z.enum(['APPROVED', 'REJECTED', 'CANCELLED']),
      rejectionReason: z.string().optional(),
    });
    const data = schema.parse(req.body);

    if (req.user!.role === 'HOSPITAL' && data.status !== 'CANCELLED') {
      throw new AppError('Bệnh viện chỉ có quyền hủy yêu cầu đang chờ', 403);
    }

    const reviewerId =
      data.status === 'APPROVED' || data.status === 'REJECTED' ? req.user!.id : null;

    let updated;
    if (req.user!.role === 'HOSPITAL') {
      updated = await query(
        `UPDATE blood_requests br
         SET status = $1::request_status
         FROM hospitals h
         WHERE br.id = $2
           AND br.hospital_id = h.id
           AND h.user_id = $3
           AND br.status = 'PENDING'
         RETURNING br.*`,
        [data.status, req.params.id, req.user!.id]
      );
    } else {
      updated = await query(
        `UPDATE blood_requests
         SET status = $1::request_status,
             rejection_reason = COALESCE($2, rejection_reason),
             reviewed_by = COALESCE($3::uuid, reviewed_by)
         WHERE id = $4 AND status IN ('PENDING', 'APPROVED')
         RETURNING *`,
        [data.status, data.rejectionReason ?? null, reviewerId, req.params.id]
      );
    }

    if (!updated.rows[0]) {
      throw new AppError('Không thể cập nhật trạng thái yêu cầu này', 400);
    }

    await logAudit({
      userId: req.user!.id,
      action: 'BLOOD_REQUEST_STATUS_UPDATED',
      entityType: 'blood_requests',
      entityId: String(req.params.id),
      details: { status: data.status },
    });

    res.json({ request: updated.rows[0] });
  })
);

export default router;
