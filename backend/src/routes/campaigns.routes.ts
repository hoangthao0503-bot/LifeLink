import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db';
import { authenticate, authorize } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/asyncHandler';
import { logAudit } from '../utils/audit';

const router = Router();

const campaignSchema = z.object({
  title: z.string().min(3, 'Tên chiến dịch quá ngắn'),
  description: z.string().optional(),
  locationName: z.string().min(2, 'Vui lòng nhập địa điểm'),
  address: z.string().min(3, 'Vui lòng nhập địa chỉ'),
  startDate: z.string(),
  endDate: z.string(),
  targetUnits: z.coerce.number().int().positive(),
  maxDonorsPerDay: z.coerce.number().int().positive().default(100),
  status: z.enum(['UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED']).optional(),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const status = req.query.status as string | undefined;
    const province = (req.query.province as string | undefined)?.trim() || '';
    const search = (req.query.search as string | undefined)?.trim() || '';
    const params: unknown[] = [];
    const conditions: string[] = [];
    if (status) {
      params.push(status);
      conditions.push(`c.status = $${params.length}`);
    }
    if (province) {
      params.push(`%${province}%`);
      conditions.push(`(c.address ILIKE $${params.length} OR c.location_name ILIKE $${params.length})`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(c.title ILIKE $${params.length} OR c.location_name ILIKE $${params.length} OR c.address ILIKE $${params.length})`
      );
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT c.*,
              COALESCE(s.total_registered, 0)::int AS total_registered,
              COALESCE(s.total_donations, 0)::int AS total_donations,
              COALESCE(s.total_volume_ml, 0)::int AS total_volume_ml
       FROM campaigns c
       LEFT JOIN v_campaign_statistics s ON s.id = c.id
       ${where}
       ORDER BY
         CASE c.status WHEN 'ACTIVE' THEN 0 WHEN 'UPCOMING' THEN 1 WHEN 'COMPLETED' THEN 2 ELSE 3 END,
         c.start_date ASC`,
      params
    );
    res.json({ campaigns: result.rows });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const result = await query(
      `SELECT c.*,
              COALESCE(s.total_registered, 0)::int AS total_registered,
              COALESCE(s.total_donations, 0)::int AS total_donations,
              COALESCE(s.total_volume_ml, 0)::int AS total_volume_ml
       FROM campaigns c
       LEFT JOIN v_campaign_statistics s ON s.id = c.id
       WHERE c.id = $1`,
      [req.params.id]
    );
    if (!result.rows[0]) {
      throw new AppError('Không tìm thấy chiến dịch', 404);
    }
    res.json({ campaign: result.rows[0] });
  })
);

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const data = campaignSchema.parse(req.body);
    const result = await query(
      `INSERT INTO campaigns
        (title, description, location_name, address, start_date, end_date, target_units, max_donors_per_day, status, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        data.title,
        data.description ?? null,
        data.locationName,
        data.address,
        data.startDate,
        data.endDate,
        data.targetUnits,
        data.maxDonorsPerDay,
        data.status ?? 'UPCOMING',
        req.user!.id,
      ]
    );
    await logAudit({
      userId: req.user!.id,
      action: 'CAMPAIGN_CREATED',
      entityType: 'campaigns',
      entityId: result.rows[0].id,
      details: { title: data.title },
    });
    res.status(201).json({ campaign: result.rows[0] });
  })
);

router.patch(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const data = campaignSchema.partial().parse(req.body);
    const result = await query(
      `UPDATE campaigns
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           location_name = COALESCE($3, location_name),
           address = COALESCE($4, address),
           start_date = COALESCE($5, start_date),
           end_date = COALESCE($6, end_date),
           target_units = COALESCE($7, target_units),
           max_donors_per_day = COALESCE($8, max_donors_per_day),
           status = COALESCE($9, status)
       WHERE id = $10
       RETURNING *`,
      [
        data.title ?? null,
        data.description ?? null,
        data.locationName ?? null,
        data.address ?? null,
        data.startDate ?? null,
        data.endDate ?? null,
        data.targetUnits ?? null,
        data.maxDonorsPerDay ?? null,
        data.status ?? null,
        req.params.id,
      ]
    );
    if (!result.rows[0]) {
      throw new AppError('Không tìm thấy chiến dịch', 404);
    }
    await logAudit({
      userId: req.user!.id,
      action: 'CAMPAIGN_UPDATED',
      entityType: 'campaigns',
      entityId: String(req.params.id),
      details: data,
    });
    res.json({ campaign: result.rows[0] });
  })
);

export default router;
