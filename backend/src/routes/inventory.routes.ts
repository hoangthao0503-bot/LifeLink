import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../db';
import { authenticate, authorize } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/asyncHandler';
import { logAudit } from '../utils/audit';

const router = Router();

router.use(authenticate);

router.get(
  '/summary',
  authorize('INVENTORY_STAFF', 'MEDICAL_STAFF', 'HOSPITAL', 'ADMIN'),
  asyncHandler(async (_req, res) => {
    const summaryRes = await query(
      `SELECT blood_type, component_type,
              available_units::int, available_volume_ml::int,
              quarantine_units::int, expiring_soon_units::int, issued_units::int
       FROM v_blood_inventory_summary
       ORDER BY blood_type, component_type`
    );

    const byBloodGroupRes = await query(
      `SELECT blood_type,
              COUNT(*) FILTER (WHERE status = 'AVAILABLE' AND expiry_date >= CURRENT_DATE)::int AS available_units,
              COUNT(*) FILTER (WHERE status = 'QUARANTINE')::int AS quarantine_units,
              COUNT(*) FILTER (WHERE status = 'AVAILABLE' AND expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '7 days')::date)::int AS expiring_soon_units
       FROM blood_units
       WHERE blood_type <> 'UNKNOWN'
       GROUP BY blood_type
       ORDER BY blood_type`
    );

    res.json({
      summary: summaryRes.rows,
      byBloodGroup: byBloodGroupRes.rows,
    });
  })
);

router.get(
  '/units',
  authorize('INVENTORY_STAFF', 'MEDICAL_STAFF', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const bloodType = req.query.bloodType as string | undefined;
    const componentType = req.query.componentType as string | undefined;
    const status = req.query.status as string | undefined;
    const expiringSoon = req.query.expiringSoon === 'true';
    const search = (req.query.search as string | undefined)?.trim() || '';

    const params: unknown[] = [];
    const conditions: string[] = [];

    if (bloodType) {
      params.push(bloodType);
      conditions.push(`bu.blood_type = $${params.length}`);
    }
    if (componentType) {
      params.push(componentType);
      conditions.push(`bu.component_type = $${params.length}`);
    }
    if (status) {
      params.push(status);
      conditions.push(`bu.status = $${params.length}`);
    }
    if (expiringSoon) {
      conditions.push(
        `bu.status = 'AVAILABLE' AND bu.expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '7 days')::date`
      );
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(bu.unit_code ILIKE $${params.length} OR d.bag_barcode ILIKE $${params.length} OR u.full_name ILIKE $${params.length})`
      );
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT bu.*,
              d.bag_barcode, d.donated_at,
              u.full_name AS donor_name,
              br.request_code
       FROM blood_units bu
       JOIN donations d ON d.id = bu.donation_id
       JOIN donor_profiles dp ON dp.id = d.donor_id
       JOIN users u ON u.id = dp.user_id
       LEFT JOIN blood_requests br ON br.id = bu.reserved_request_id
       ${where}
       ORDER BY
         CASE bu.status WHEN 'AVAILABLE' THEN 0 WHEN 'QUARANTINE' THEN 1 ELSE 2 END,
         bu.expiry_date ASC`,
      params
    );

    res.json({ units: result.rows });
  })
);

router.get(
  '/transactions',
  authorize('INVENTORY_STAFF', 'ADMIN'),
  asyncHandler(async (_req, res) => {
    const result = await query(
      `SELECT it.*,
              bu.unit_code, bu.blood_type, bu.component_type,
              u.full_name AS performed_by_name,
              br.request_code
       FROM inventory_transactions it
       JOIN blood_units bu ON bu.id = it.blood_unit_id
       LEFT JOIN users u ON u.id = it.performed_by
       LEFT JOIN blood_requests br ON br.id = it.request_id
       ORDER BY it.created_at DESC
       LIMIT 100`
    );
    res.json({ transactions: result.rows });
  })
);

router.post(
  '/units/:id/discard',
  authorize('INVENTORY_STAFF', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      reason: z.string().min(3, 'Vui lòng nhập lý do hủy túi máu'),
    });
    const { reason } = schema.parse(req.body);

    const unit = await withTransaction(async (client) => {
      const updated = await client.query(
        `UPDATE blood_units
         SET status = 'DISCARDED'
         WHERE id = $1 AND status IN ('AVAILABLE', 'QUARANTINE', 'EXPIRED')
         RETURNING *`,
        [req.params.id]
      );
      if (!updated.rows[0]) {
        throw new AppError('Không thể hủy túi máu ở trạng thái hiện tại', 400);
      }

      await client.query(
        `INSERT INTO inventory_transactions (blood_unit_id, transaction_type, performed_by, notes)
         VALUES ($1, 'DISCARD', $2, $3)`,
        [req.params.id, req.user!.id, reason]
      );

      await logAudit(
        {
          userId: req.user!.id,
          action: 'BLOOD_UNIT_DISCARDED',
          entityType: 'blood_units',
          entityId: String(req.params.id),
          details: { reason },
        },
        client
      );

      return updated.rows[0];
    });

    res.json({ unit });
  })
);

router.post(
  '/expire-overdue',
  authorize('INVENTORY_STAFF', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const expired = await withTransaction(async (client) => {
      const unitsRes = await client.query<{ id: string }>(
        `UPDATE blood_units
         SET status = 'EXPIRED'
         WHERE status IN ('AVAILABLE', 'QUARANTINE')
           AND expiry_date < CURRENT_DATE
         RETURNING id`
      );
      for (const row of unitsRes.rows) {
        await client.query(
          `INSERT INTO inventory_transactions (blood_unit_id, transaction_type, performed_by, notes)
           VALUES ($1, 'EXPIRE', $2, 'Tự động đánh dấu hết hạn sử dụng')`,
          [row.id, req.user!.id]
        );
      }
      return unitsRes.rows.length;
    });

    res.json({ expiredCount: expired });
  })
);

router.post(
  '/requests/:id/issue-fefo',
  authorize('INVENTORY_STAFF', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      maxUnits: z.coerce.number().int().positive().optional(),
    });
    const { maxUnits } = schema.parse(req.body ?? {});

    const outcome = await withTransaction(async (client) => {
      const allocRes = await client.query<{ allocated: number }>(
        `SELECT fn_issue_blood_units_fefo($1, $2, $3) AS allocated`,
        [req.params.id, req.user!.id, maxUnits ?? null]
      );
      const allocated = Number(allocRes.rows[0]?.allocated ?? 0);

      if (allocated === 0) {
        throw new AppError(
          'Không có túi máu tương thích khả dụng trong kho để cấp phát',
          400
        );
      }

      const reqRes = await client.query(
        'SELECT * FROM blood_requests WHERE id = $1',
        [req.params.id]
      );

      await logAudit(
        {
          userId: req.user!.id,
          action: 'BLOOD_UNITS_ISSUED_FEFO',
          entityType: 'blood_requests',
          entityId: String(req.params.id),
          details: { allocated },
        },
        client
      );

      return { allocated, request: reqRes.rows[0] };
    });

    res.json(outcome);
  })
);

export default router;
