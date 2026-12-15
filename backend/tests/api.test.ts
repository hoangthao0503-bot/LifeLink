import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { initDatabase, resetTestDatabase } from '../src/db';

const app = createApp();

async function loginAs(email: string, password = '123456') {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  return res.body.token as string;
}

describe('LifeLink Blood Donor Management System API & DBMS Triggers', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.PG_DATA_DIR = 'memory://';
    await initDatabase();
  });

  afterAll(async () => {
    await resetTestDatabase();
  });

  it('logs in all 5 roles and enforces RBAC boundaries', async () => {
    const donorToken = await loginAs('donor1@lifelink.vn');
    const doctorToken = await loginAs('doctor@lifelink.vn');
    const inventoryToken = await loginAs('inventory@lifelink.vn');
    const hospitalToken = await loginAs('hospital@lifelink.vn');
    const adminToken = await loginAs('admin@lifelink.vn');

    // Donor cannot access admin or medical routes
    const r1 = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${donorToken}`);
    expect(r1.status).toBe(403);

    const r2 = await request(app)
      .get('/api/medical/appointments')
      .set('Authorization', `Bearer ${hospitalToken}`);
    expect(r2.status).toBe(403);

    // Admin can access overview KPIs
    const adminRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.kpis.total_donors).toBeGreaterThanOrEqual(5);
    expect(adminRes.body.kpis.available_units).toBeGreaterThanOrEqual(4);

    // Inventory & Doctor & Hospital can view inventory summary
    for (const token of [doctorToken, inventoryToken, hospitalToken]) {
      const inv = await request(app)
        .get('/api/inventory/summary')
        .set('Authorization', `Bearer ${token}`);
      expect(inv.status).toBe(200);
      expect(Array.isArray(inv.body.summary)).toBe(true);
    }
  });

  it('enforces 84-day donation eligibility trigger in PostgreSQL', async () => {
    // donor3 donated 15 days ago -> must be rejected by trg_check_donor_eligibility
    const donor3Token = await loginAs('donor3@lifelink.vn');
    const campaigns = await request(app).get('/api/campaigns');
    const upcomingCampaign = campaigns.body.campaigns.find(
      (c: any) => c.status === 'UPCOMING'
    );
    expect(upcomingCampaign).toBeDefined();

    const bookRes = await request(app)
      .post('/api/donors/me/appointments')
      .set('Authorization', `Bearer ${donor3Token}`)
      .send({
        campaignId: upcomingCampaign.id,
        scheduledAt: new Date(Date.now() + 9 * 86400000).toISOString(),
        timeSlot: '09:00-10:00',
      });

    expect(bookRes.status).toBe(400);
    expect(bookRes.body.error).toContain('84 ngày');
  });

  it('runs end-to-end medical flow: screening -> donation -> lab test -> auto-release to inventory -> FEFO issue', async () => {
    const doctorToken = await loginAs('doctor@lifelink.vn');
    const inventoryToken = await loginAs('inventory@lifelink.vn');
    const hospitalToken = await loginAs('hospital@lifelink.vn');

    // 1. Donor4 already has a CHECKED_IN appointment (50000000-0000-0000-0000-000000000005)
    const apptId = '50000000-0000-0000-0000-000000000005';

    // 2. Medical Staff performs Health Screening (PASSED)
    const scrRes = await request(app)
      .post('/api/medical/screenings')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        appointmentId: apptId,
        weightKg: 51,
        heightCm: 162,
        temperatureC: 36.6,
        systolicBp: 115,
        diastolicBp: 75,
        heartRate: 72,
        hemoglobinGDl: 13.0,
        questionnaireOk: true,
        result: 'PASSED',
        notes: 'Đạt chuẩn hiến máu',
      });
    expect(scrRes.status).toBe(201);

    // 3. Medical Staff records Donation -> creates QUARANTINE blood_unit
    const donRes = await request(app)
      .post('/api/medical/donations')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        appointmentId: apptId,
        volumeMl: 350,
        bagBarcode: 'LL-TEST-9001',
        componentType: 'RED_BLOOD_CELLS',
        storageLocation: 'Tủ lạnh 4°C (A1)',
      });
    expect(donRes.status).toBe(201);
    expect(donRes.body.bloodUnit.status).toBe('QUARANTINE');
    const donationId = donRes.body.donation.id;
    const unitId = donRes.body.bloodUnit.id;

    // 4. Medical Staff submits negative Lab Tests -> trigger releases unit to AVAILABLE
    const labRes = await request(app)
      .post('/api/medical/lab-tests')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        donationId,
        confirmedBloodType: 'AB-',
        hivStatus: 'NEGATIVE',
        hbvStatus: 'NEGATIVE',
        hcvStatus: 'NEGATIVE',
        syphilisStatus: 'NEGATIVE',
        malariaStatus: 'NEGATIVE',
        notes: 'Âm tính toàn bộ',
      });
    expect(labRes.status).toBe(201);
    expect(labRes.body.labTest.is_safe_for_use).toBe(true);

    const unitsRes = await request(app)
      .get('/api/inventory/units?bloodType=AB-')
      .set('Authorization', `Bearer ${inventoryToken}`);
    expect(unitsRes.status).toBe(200);
    const releasedUnit = unitsRes.body.units.find((u: any) => u.id === unitId);
    expect(releasedUnit.status).toBe('AVAILABLE');

    // 5. Hospital requests 1 unit of AB- RED_BLOOD_CELLS
    const reqRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${hospitalToken}`)
      .send({
        bloodType: 'AB-',
        componentType: 'RED_BLOOD_CELLS',
        unitsRequested: 1,
        urgency: 'EMERGENCY',
        patientName: 'Lê Văn Cấp Cứu',
        patientDiagnosis: 'Phẫu thuật tim',
        neededBy: new Date(Date.now() + 3600000).toISOString(),
      });
    expect(reqRes.status).toBe(201);
    const bloodRequestId = reqRes.body.request.id;

    // 6. Inventory Staff runs FEFO allocation
    const issueRes = await request(app)
      .post(`/api/inventory/requests/${bloodRequestId}/issue-fefo`)
      .set('Authorization', `Bearer ${inventoryToken}`)
      .send({});
    expect(issueRes.status).toBe(200);
    expect(issueRes.body.allocated).toBe(1);
    expect(issueRes.body.request.status).toBe('FULFILLED');
  });

  it('auto-discards quarantine blood unit when lab test has a positive marker', async () => {
    const doctorToken = await loginAs('doctor@lifelink.vn');
    const inventoryToken = await loginAs('inventory@lifelink.vn');

    // Seeded donation 4 (70000000-0000-0000-0000-000000000004) has unit 80000000-0000-0000-0000-000000000006 in QUARANTINE
    const labRes = await request(app)
      .post('/api/medical/lab-tests')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        donationId: '70000000-0000-0000-0000-000000000004',
        confirmedBloodType: 'O-',
        hivStatus: 'NEGATIVE',
        hbvStatus: 'POSITIVE',
        hcvStatus: 'NEGATIVE',
        syphilisStatus: 'NEGATIVE',
        malariaStatus: 'NEGATIVE',
        notes: 'Phát hiện HBV dương tính',
      });
    expect(labRes.status).toBe(201);
    expect(labRes.body.labTest.is_safe_for_use).toBe(false);

    const unitsRes = await request(app)
      .get('/api/inventory/units?status=DISCARDED')
      .set('Authorization', `Bearer ${inventoryToken}`);
    expect(unitsRes.status).toBe(200);
    const discarded = unitsRes.body.units.find(
      (u: any) => u.id === '80000000-0000-0000-0000-000000000006'
    );
    expect(discarded).toBeDefined();
    expect(discarded.status).toBe('DISCARDED');
  });

  it('supports donor profile update, donor directory search, and hospital listing for admin', async () => {
    const donorToken = await loginAs('donor1@lifelink.vn');
    const doctorToken = await loginAs('doctor@lifelink.vn');
    const adminToken = await loginAs('admin@lifelink.vn');

    const updateRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        address: 'Quận 3, TP.HCM - Đã cập nhật',
        weightKg: 69,
        emergencyContactName: 'Phạm Minh Tâm',
      });
    expect(updateRes.status).toBe(200);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${donorToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.profile.address).toBe('Quận 3, TP.HCM - Đã cập nhật');

    const donorsRes = await request(app)
      .get('/api/donors?eligibleOnly=true&search=Tuấn')
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(donorsRes.status).toBe(200);
    expect(donorsRes.body.donors.length).toBeGreaterThanOrEqual(1);

    const hospRes = await request(app)
      .get('/api/requests/hospitals')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(hospRes.status).toBe(200);
    expect(hospRes.body.hospitals.length).toBeGreaterThanOrEqual(2);
  });

  it('serves public portal summary without authentication or PII', async () => {
    const res = await request(app).get('/api/public/portal-summary');
    expect(res.status).toBe(200);
    expect(res.body.stats).toBeDefined();
    expect(res.body.stats.total_donors).toBeGreaterThanOrEqual(425);
    expect(res.body.stats.partner_hospitals).toBeGreaterThanOrEqual(14);
    expect(Array.isArray(res.body.bloodGroups)).toBe(true);
    expect(Array.isArray(res.body.campaigns)).toBe(true);
    expect(res.body.campaigns.length).toBeGreaterThanOrEqual(8);
  });

  it('supports nationwide Vietnam locations, province filtering, and donor pagination', async () => {
    const doctorToken = await loginAs('doctor@lifelink.vn');

    const pagedRes = await request(app)
      .get('/api/donors?page=2&limit=25')
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(pagedRes.status).toBe(200);
    expect(pagedRes.body.donors.length).toBe(25);
    expect(pagedRes.body.total).toBeGreaterThanOrEqual(425);
    expect(pagedRes.body.totalPages).toBeGreaterThanOrEqual(17);

    const hanoiRes = await request(app)
      .get(`/api/donors?province=${encodeURIComponent('Hà Nội')}`)
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(hanoiRes.status).toBe(200);
    expect(hanoiRes.body.total).toBeGreaterThanOrEqual(20);
    expect(
      hanoiRes.body.donors.every((d: any) => String(d.address || '').includes('Hà Nội'))
    ).toBe(true);

    const danangCampRes = await request(app).get(
      `/api/campaigns?province=${encodeURIComponent('Đà Nẵng')}`
    );
    expect(danangCampRes.status).toBe(200);
    expect(danangCampRes.body.campaigns.length).toBeGreaterThanOrEqual(1);
  });

  it('approves, rejects, and cancels blood requests without SQL type errors', async () => {
    const inventoryToken = await loginAs('inventory@lifelink.vn');
    const hospitalToken = await loginAs('hospital@lifelink.vn');
    const adminToken = await loginAs('admin@lifelink.vn');

    const createReq = async (patientName: string) => {
      const res = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${hospitalToken}`)
        .send({
          bloodType: 'O+',
          componentType: 'RED_BLOOD_CELLS',
          unitsRequested: 2,
          urgency: 'URGENT',
          patientName,
          patientDiagnosis: 'Kiểm thử trạng thái yêu cầu',
          neededBy: new Date(Date.now() + 3600000).toISOString(),
        });
      expect(res.status).toBe(201);
      return res.body.request.id as string;
    };

    const reqForApprove = await createReq('BN Duyệt');
    const reqForReject = await createReq('BN Từ chối');
    const reqForCancel = await createReq('BN Hủy');

    // Hospital cannot approve
    const forbiddenApprove = await request(app)
      .patch(`/api/requests/${reqForApprove}/status`)
      .set('Authorization', `Bearer ${hospitalToken}`)
      .send({ status: 'APPROVED' });
    expect(forbiddenApprove.status).toBe(403);

    // Inventory staff approves
    const approveRes = await request(app)
      .patch(`/api/requests/${reqForApprove}/status`)
      .set('Authorization', `Bearer ${inventoryToken}`)
      .send({ status: 'APPROVED' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.request.status).toBe('APPROVED');
    expect(approveRes.body.request.reviewed_by).toBeTruthy();

    // Inventory staff rejects with reason
    const rejectRes = await request(app)
      .patch(`/api/requests/${reqForReject}/status`)
      .set('Authorization', `Bearer ${inventoryToken}`)
      .send({ status: 'REJECTED', rejectionReason: 'Tạm hết chế phẩm phù hợp' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.request.status).toBe('REJECTED');
    expect(rejectRes.body.request.rejection_reason).toBe('Tạm hết chế phẩm phù hợp');
    expect(rejectRes.body.request.reviewed_by).toBeTruthy();

    // Hospital cancels its own PENDING request
    const cancelRes = await request(app)
      .patch(`/api/requests/${reqForCancel}/status`)
      .set('Authorization', `Bearer ${hospitalToken}`)
      .send({ status: 'CANCELLED' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.request.status).toBe('CANCELLED');

    // Admin can cancel an already-APPROVED request
    const adminCancelRes = await request(app)
      .patch(`/api/requests/${reqForApprove}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CANCELLED' });
    expect(adminCancelRes.status).toBe(200);
    expect(adminCancelRes.body.request.status).toBe('CANCELLED');
    expect(adminCancelRes.body.request.reviewed_by).toBeTruthy();
  });
});
