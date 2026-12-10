import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query, withTransaction } from '../db';
import { authenticate, authorize } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/asyncHandler';
import { logAudit } from '../utils/audit';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [kpiRes, bloodGroupRes, recentDonationsRes, urgentRequestsRes] =
      await Promise.all([
        query(`
          SELECT
            (SELECT COUNT(*)::int FROM donor_profiles) AS total_donors,
            (SELECT COUNT(*)::int FROM campaigns WHERE status IN ('ACTIVE', 'UPCOMING')) AS active_campaigns,
            (SELECT COUNT(*)::int FROM blood_units WHERE status = 'AVAILABLE' AND expiry_date >= CURRENT_DATE) AS available_units,
            (SELECT COUNT(*)::int FROM blood_units WHERE status = 'QUARANTINE') AS quarantine_units,
            (SELECT COUNT(*)::int FROM blood_units WHERE status = 'AVAILABLE' AND expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '7 days')::date) AS expiring_soon_units,
            (SELECT COUNT(*)::int FROM blood_requests WHERE status IN ('PENDING', 'APPROVED', 'PARTIALLY_FULFILLED')) AS open_requests,
            (SELECT COUNT(*)::int FROM donations) AS total_donations
        `),
        query(`
          SELECT blood_type,
                 COUNT(*) FILTER (WHERE status = 'AVAILABLE' AND expiry_date >= CURRENT_DATE)::int AS available_units,
                 COUNT(*) FILTER (WHERE status = 'QUARANTINE')::int AS quarantine_units,
                 COUNT(*) FILTER (WHERE status = 'ISSUED')::int AS issued_units
          FROM blood_units
          WHERE blood_type <> 'UNKNOWN'
          GROUP BY blood_type
          ORDER BY blood_type
        `),
        query(`
          SELECT TO_CHAR(DATE_TRUNC('month', donated_at), 'YYYY-MM') AS month,
                 COUNT(*)::int AS donations_count,
                 COALESCE(SUM(volume_ml), 0)::int AS volume_ml
          FROM donations
          GROUP BY DATE_TRUNC('month', donated_at)
          ORDER BY month ASC
          LIMIT 12
        `),
        query(`
          SELECT br.id, br.request_code, br.blood_type, br.component_type,
                 br.units_requested, br.units_fulfilled, br.urgency, br.status, br.needed_by,
                 h.hospital_name
          FROM blood_requests br
          JOIN hospitals h ON h.id = br.hospital_id
          WHERE br.status IN ('PENDING', 'APPROVED', 'PARTIALLY_FULFILLED')
          ORDER BY
            CASE br.urgency WHEN 'EMERGENCY' THEN 0 WHEN 'URGENT' THEN 1 ELSE 2 END,
            br.needed_by ASC
          LIMIT 8
        `),
      ]);

    res.json({
      kpis: kpiRes.rows[0],
      bloodGroups: bloodGroupRes.rows,
      monthlyTrend: recentDonationsRes.rows,
      openRequests: urgentRequestsRes.rows,
    });
  })
);

router.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const result = await query(
      `SELECT u.id, u.email, u.full_name, u.phone, u.role, u.is_active, u.created_at,
              sp.employee_code, sp.department, sp.position,
              h.hospital_name, h.hospital_code,
              dp.blood_type, dp.total_donations
       FROM users u
       LEFT JOIN staff_profiles sp ON sp.user_id = u.id
       LEFT JOIN hospitals h ON h.user_id = u.id
       LEFT JOIN donor_profiles dp ON dp.user_id = u.id
       ORDER BY u.created_at DESC`
    );
    res.json({ users: result.rows });
  })
);

router.post(
  '/users',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(6),
      fullName: z.string().min(2),
      phone: z.string().min(9),
      role: z.enum(['MEDICAL_STAFF', 'INVENTORY_STAFF', 'ADMIN', 'HOSPITAL']),
      department: z.string().optional(),
      position: z.string().optional(),
      employeeCode: z.string().optional(),
      hospitalName: z.string().optional(),
      hospitalCode: z.string().optional(),
      address: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const hash = await bcrypt.hash(data.password, 10);

    const created = await withTransaction(async (client) => {
      const userRes = await client.query<{
        id: string;
        email: string;
        full_name: string;
        role: string;
      }>(
        `INSERT INTO users (email, password_hash, full_name, phone, role)
         VALUES (LOWER($1), $2, $3, $4, $5)
         RETURNING id, email, full_name, role`,
        [data.email, hash, data.fullName, data.phone, data.role]
      );
      const user = userRes.rows[0];

      if (data.role === 'HOSPITAL') {
        await client.query(
          `INSERT INTO hospitals (user_id, hospital_code, hospital_name, address, contact_person, contact_phone)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            user.id,
            data.hospitalCode || `HOSP-${Date.now().toString().slice(-4)}`,
            data.hospitalName || data.fullName,
            data.address || 'Chưa cập nhật',
            data.fullName,
            data.phone,
          ]
        );
      } else {
        await client.query(
          `INSERT INTO staff_profiles (user_id, employee_code, department, position)
           VALUES ($1, $2, $3, $4)`,
          [
            user.id,
            data.employeeCode || `EMP-${Date.now().toString().slice(-5)}`,
            data.department || 'Trung tâm Hiến máu LifeLink',
            data.position || data.role,
          ]
        );
      }

      await logAudit(
        {
          userId: req.user!.id,
          action: 'ADMIN_USER_CREATED',
          entityType: 'users',
          entityId: user.id,
          details: { role: data.role, email: user.email },
        },
        client
      );

      return user;
    });

    res.status(201).json({ user: created });
  })
);

router.patch(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      role: z
        .enum(['DONOR', 'MEDICAL_STAFF', 'INVENTORY_STAFF', 'HOSPITAL', 'ADMIN'])
        .optional(),
      isActive: z.boolean().optional(),
    });
    const data = schema.parse(req.body);

    if (req.params.id === req.user!.id && data.isActive === false) {
      throw new AppError('Không thể tự khóa tài khoản của chính mình', 400);
    }

    const updated = await query(
      `UPDATE users
       SET role = COALESCE($1, role),
           is_active = COALESCE($2, is_active)
       WHERE id = $3
       RETURNING id, email, full_name, role, is_active`,
      [data.role ?? null, data.isActive ?? null, req.params.id]
    );
    if (!updated.rows[0]) {
      throw new AppError('Không tìm thấy tài khoản', 404);
    }

    await logAudit({
      userId: req.user!.id,
      action: 'ADMIN_USER_UPDATED',
      entityType: 'users',
      entityId: String(req.params.id),
      details: data,
    });

    res.json({ user: updated.rows[0] });
  })
);

router.get(
  '/audit-logs',
  asyncHandler(async (_req, res) => {
    const result = await query(
      `SELECT al.*, u.full_name AS user_name, u.email AS user_email, u.role AS user_role
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ORDER BY al.created_at DESC
       LIMIT 100`
    );
    res.json({ logs: result.rows });
  })
);

export default router;
