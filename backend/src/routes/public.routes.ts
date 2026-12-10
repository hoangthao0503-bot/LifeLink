import { Router } from 'express';
import { query } from '../db';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get(
  '/portal-summary',
  asyncHandler(async (_req, res) => {
    const [statsRes, bloodRes, campaignsRes] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM donor_profiles) AS total_donors,
          (SELECT COUNT(*)::int FROM donations) AS total_donations,
          (SELECT COALESCE(SUM(volume_ml), 0)::int FROM donations) AS total_volume_ml,
          (SELECT COUNT(*)::int FROM campaigns WHERE status IN ('ACTIVE', 'UPCOMING')) AS open_campaigns,
          (SELECT COUNT(*)::int FROM hospitals WHERE is_verified = TRUE) AS partner_hospitals,
          (SELECT COUNT(*)::int FROM blood_units WHERE status = 'AVAILABLE' AND expiry_date >= CURRENT_DATE) AS available_units
      `),
      query(`
        SELECT blood_type,
               COUNT(*) FILTER (WHERE status = 'AVAILABLE' AND expiry_date >= CURRENT_DATE)::int AS available_units
        FROM blood_units
        WHERE blood_type <> 'UNKNOWN'
        GROUP BY blood_type
        ORDER BY blood_type
      `),
      query(`
        SELECT c.id, c.title, c.description, c.location_name, c.address,
               c.start_date, c.end_date, c.target_units, c.status,
               COALESCE(s.total_registered, 0)::int AS total_registered,
               COALESCE(s.total_donations, 0)::int AS total_donations
        FROM campaigns c
        LEFT JOIN v_campaign_statistics s ON s.id = c.id
        WHERE c.status IN ('ACTIVE', 'UPCOMING')
        ORDER BY
          CASE c.status WHEN 'ACTIVE' THEN 0 ELSE 1 END,
          c.start_date ASC
        LIMIT 20
      `),
    ]);

    res.json({
      stats: statsRes.rows[0],
      bloodGroups: bloodRes.rows,
      campaigns: campaignsRes.rows,
    });
  })
);

export default router;
