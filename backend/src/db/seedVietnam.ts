import { query, resetTestDatabase, runSqlFile } from './index';

async function main() {
  console.log('Applying nationwide Vietnam expansion & 420 donor seed...');
  await runSqlFile('04_seed_vietnam_expansion.sql');

  const stats = await query(`
    SELECT
      (SELECT COUNT(*)::int FROM users) AS total_users,
      (SELECT COUNT(*)::int FROM donor_profiles) AS total_donors,
      (SELECT COUNT(*)::int FROM hospitals) AS total_hospitals,
      (SELECT COUNT(*)::int FROM campaigns) AS total_campaigns,
      (SELECT COUNT(*)::int FROM donations) AS total_donations,
      (SELECT COUNT(*)::int FROM blood_units) AS total_blood_units
  `);
  console.log('Database summary after seed:', stats.rows[0]);
  await resetTestDatabase();
  process.exit(0);
}

main().catch((err) => {
  console.error('Failed to apply Vietnam expansion seed:', err);
  process.exit(1);
});
