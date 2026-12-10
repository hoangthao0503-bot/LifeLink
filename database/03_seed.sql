-- ============================================================================
-- LifeLink Blood Donor Management System - Sample Seed Data
-- Default password for all demo accounts: 123456
-- ============================================================================

-- 1. USERS (5 Roles)
INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES
  ('10000000-0000-0000-0000-000000000001', 'admin@lifelink.vn',     '$2a$10$roXJcrPVQbDkkmq5fotpgua8KZTyvsOGDE6Yt8TAYGRBLGp8hvWKW', 'Nguyễn Quản Trị',       '0901000001', 'ADMIN'),
  ('10000000-0000-0000-0000-000000000002', 'doctor@lifelink.vn',    '$2a$10$roXJcrPVQbDkkmq5fotpgua8KZTyvsOGDE6Yt8TAYGRBLGp8hvWKW', 'BS. Trần Minh Khoa',    '0901000002', 'MEDICAL_STAFF'),
  ('10000000-0000-0000-0000-000000000003', 'inventory@lifelink.vn', '$2a$10$roXJcrPVQbDkkmq5fotpgua8KZTyvsOGDE6Yt8TAYGRBLGp8hvWKW', 'Lê Thu Hà',             '0901000003', 'INVENTORY_STAFF'),
  ('10000000-0000-0000-0000-000000000004', 'hospital@lifelink.vn',  '$2a$10$roXJcrPVQbDkkmq5fotpgua8KZTyvsOGDE6Yt8TAYGRBLGp8hvWKW', 'BS. Phạm Quốc Bảo',     '0283855413', 'HOSPITAL'),
  ('10000000-0000-0000-0000-000000000005', 'hospital2@lifelink.vn', '$2a$10$roXJcrPVQbDkkmq5fotpgua8KZTyvsOGDE6Yt8TAYGRBLGp8hvWKW', 'BS. Vũ Hoàng Nam',      '0243869373', 'HOSPITAL'),
  ('10000000-0000-0000-0000-000000000011', 'donor1@lifelink.vn',    '$2a$10$roXJcrPVQbDkkmq5fotpgua8KZTyvsOGDE6Yt8TAYGRBLGp8hvWKW', 'Phạm Anh Tuấn',         '0912000011', 'DONOR'),
  ('10000000-0000-0000-0000-000000000012', 'donor2@lifelink.vn',    '$2a$10$roXJcrPVQbDkkmq5fotpgua8KZTyvsOGDE6Yt8TAYGRBLGp8hvWKW', 'Hoàng Thị Lan',         '0912000012', 'DONOR'),
  ('10000000-0000-0000-0000-000000000013', 'donor3@lifelink.vn',    '$2a$10$roXJcrPVQbDkkmq5fotpgua8KZTyvsOGDE6Yt8TAYGRBLGp8hvWKW', 'Vũ Đức Mạnh',           '0912000013', 'DONOR'),
  ('10000000-0000-0000-0000-000000000014', 'donor4@lifelink.vn',    '$2a$10$roXJcrPVQbDkkmq5fotpgua8KZTyvsOGDE6Yt8TAYGRBLGp8hvWKW', 'Đặng Ngọc Mai',         '0912000014', 'DONOR'),
  ('10000000-0000-0000-0000-000000000015', 'donor5@lifelink.vn',    '$2a$10$roXJcrPVQbDkkmq5fotpgua8KZTyvsOGDE6Yt8TAYGRBLGp8hvWKW', 'Bùi Quang Huy',         '0912000015', 'DONOR');

-- 2. STAFF PROFILES
INSERT INTO staff_profiles (user_id, employee_code, department, license_number, position) VALUES
  ('10000000-0000-0000-0000-000000000001', 'EMP-001', 'Ban Điều hành',          'ADM-2026-01', 'Giám đốc Trung tâm'),
  ('10000000-0000-0000-0000-000000000002', 'EMP-002', 'Khoa Tiếp nhận & Sàng lọc', 'BS-098214',   'Bác sĩ Sàng lọc & Xét nghiệm'),
  ('10000000-0000-0000-0000-000000000003', 'EMP-003', 'Kho Máu & Điều phối',    'KTV-045112',  'Trưởng kho Máu');

-- 3. HOSPITALS
INSERT INTO hospitals (id, user_id, hospital_code, hospital_name, address, contact_person, contact_phone, license_code) VALUES
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000004', 'BV-CR', 'Bệnh viện Chợ Rẫy',  '201B Nguyễn Chí Thanh, Q.5, TP.HCM', 'BS. Phạm Quốc Bảo', '0283855413', 'BYT-HCM-001'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000005', 'BV-BM', 'Bệnh viện Bạch Mai', '78 Giải Phóng, Đống Đa, Hà Nội',     'BS. Vũ Hoàng Nam',  '0243869373', 'BYT-HN-002');

-- 4. DONOR PROFILES
INSERT INTO donor_profiles (id, user_id, national_id, date_of_birth, gender, blood_type, weight_kg, address, emergency_contact_name, emergency_contact_phone) VALUES
  ('30000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000011', '079095001111', '1995-04-12', 'MALE',   'O+',  68.5, 'Quận 3, TP.HCM',      'Phạm Minh Tâm',   '0912999011'),
  ('30000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000012', '079198002222', '1998-08-25', 'FEMALE', 'A+',  53.0, 'Quận Bình Thạnh, TP.HCM', 'Hoàng Văn Hùng', '0912999012'),
  ('30000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000013', '001097003333', '1997-11-03', 'MALE',   'B+',  72.0, 'Quận 10, TP.HCM',     'Vũ Thị Hương',    '0912999013'),
  ('30000000-0000-0000-0000-000000000014', '10000000-0000-0000-0000-000000000014', '079301004444', '2001-02-18', 'FEMALE', 'AB-', 50.5, 'TP. Thủ Đức, TP.HCM', 'Đặng Văn Long',   '0912999014'),
  ('30000000-0000-0000-0000-000000000015', '10000000-0000-0000-0000-000000000015', '079093005555', '1993-09-30', 'MALE',   'O-',  75.0, 'Quận 1, TP.HCM',      'Bùi Thị Nga',     '0912999015');

-- 5. CAMPAIGNS
INSERT INTO campaigns (id, title, description, location_name, address, start_date, end_date, target_units, max_donors_per_day, status, created_by) VALUES
  ('40000000-0000-0000-0000-000000000001', 'Giọt Hồng Yêu Thương 2026', 'Chiến dịch hiến máu tình nguyện trọng điểm tại trung tâm thành phố.', 'Trung tâm Hiến máu Nhân đạo TP.HCM', '106 Thiên Phước, Q. Tân Bình, TP.HCM', NOW() - INTERVAL '25 days', NOW() + INTERVAL '20 days', 200, 80, 'ACTIVE', '10000000-0000-0000-0000-000000000001'),
  ('40000000-0000-0000-0000-000000000002', 'Ngày Hội Hiến Máu Sinh Viên Bách Khoa', 'Chương trình hiến máu dành cho sinh viên và cán bộ giảng viên.', 'Hội trường A5 - ĐH Bách Khoa', '268 Lý Thường Kiệt, Q.10, TP.HCM', NOW() + INTERVAL '7 days', NOW() + INTERVAL '14 days', 150, 120, 'UPCOMING', '10000000-0000-0000-0000-000000000001'),
  ('40000000-0000-0000-0000-000000000003', 'Xuân Hồng Nghĩa Tình', 'Chiến dịch đầu năm hỗ trợ dự trữ máu khẩn cấp.', 'Nhà Văn hóa Thanh Niên', '4 Phạm Ngọc Thạch, Q.1, TP.HCM', NOW() - INTERVAL '140 days', NOW() - INTERVAL '120 days', 180, 100, 'COMPLETED', '10000000-0000-0000-0000-000000000001');

-- 6. APPOINTMENTS (Completed past donations + Active queue)
INSERT INTO appointments (id, donor_id, campaign_id, scheduled_at, time_slot, status, notes) VALUES
  -- Past completed at Xuân Hồng (125 days ago - eligible again now!)
  ('50000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000011', '40000000-0000-0000-0000-000000000003', NOW() - INTERVAL '125 days', '08:00-09:00', 'SCHEDULED', 'Lần hiến đầu năm'),
  -- Recent donations in Active campaign (10-20 days ago)
  ('50000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000012', '40000000-0000-0000-0000-000000000001', NOW() - INTERVAL '18 days',  '09:00-10:00', 'SCHEDULED', 'Hiến định kỳ'),
  ('50000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000013', '40000000-0000-0000-0000-000000000001', NOW() - INTERVAL '15 days',  '10:00-11:00', 'SCHEDULED', 'Hiến nhóm máu B+'),
  ('50000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000015', '40000000-0000-0000-0000-000000000001', NOW() - INTERVAL '3 days',   '08:00-09:00', 'SCHEDULED', 'Hiến nhóm máu hiếm O-'),
  -- Active appointments waiting for medical staff today
  ('50000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000014', '40000000-0000-0000-0000-000000000001', NOW() + INTERVAL '1 day',    '08:00-09:00', 'CHECKED_IN', 'Đã check-in tại quầy tiếp nhận');

-- 7. HEALTH SCREENINGS
INSERT INTO health_screenings (id, appointment_id, donor_id, staff_id, weight_kg, height_cm, temperature_c, systolic_bp, diastolic_bp, heart_rate, hemoglobin_g_dl, questionnaire_ok, result, notes) VALUES
  ('60000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000002', 68.5, 172, 36.6, 120, 80, 74, 14.8, TRUE, 'PASSED', 'Sức khỏe tốt'),
  ('60000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000002', 53.0, 160, 36.5, 112, 74, 78, 13.2, TRUE, 'PASSED', 'Đạt tiêu chuẩn hiến 350ml'),
  ('60000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000002', 72.0, 175, 36.7, 125, 82, 72, 15.1, TRUE, 'PASSED', 'Đủ điều kiện hiến 450ml'),
  ('60000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000015', '10000000-0000-0000-0000-000000000002', 75.0, 177, 36.6, 118, 76, 70, 15.4, TRUE, 'PASSED', 'Người hiến máu hiếm O-');

-- 8. DONATIONS (triggers update donor_profiles.last_donation_date & total_donations)
INSERT INTO donations (id, appointment_id, screening_id, donor_id, campaign_id, collected_by, volume_ml, bag_barcode, donated_at) VALUES
  ('70000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000011', '40000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 350, 'LL-2026-0001', NOW() - INTERVAL '125 days'),
  ('70000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000012', '40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 350, 'LL-2026-0002', NOW() - INTERVAL '18 days'),
  ('70000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000003', '60000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000013', '40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 450, 'LL-2026-0003', NOW() - INTERVAL '15 days'),
  ('70000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000004', '60000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000015', '40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 350, 'LL-2026-0004', NOW() - INTERVAL '3 days');

-- Donor 1 can book again in the active campaign (since 125 days > 84 days)!
INSERT INTO appointments (id, donor_id, campaign_id, scheduled_at, time_slot, status, notes) VALUES
  ('50000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000011', '40000000-0000-0000-0000-000000000001', NOW() + INTERVAL '2 days', '09:00-10:00', 'SCHEDULED', 'Đăng ký hiến máu lần 2');

-- 9. BLOOD UNITS (Initially QUARANTINE; lab_tests below release safe ones to AVAILABLE)
INSERT INTO blood_units (id, unit_code, donation_id, blood_type, component_type, volume_ml, collection_date, expiry_date, storage_location, status) VALUES
  -- From donation 1 (Plasma valid 1 year!)
  ('80000000-0000-0000-0000-000000000001', 'BAG-LL-2026-0001-P', '70000000-0000-0000-0000-000000000001', 'O+', 'PLASMA',          200, (CURRENT_DATE - INTERVAL '125 days')::date, (CURRENT_DATE + INTERVAL '240 days')::date, 'Kho lạnh sâu -30°C (B2)', 'QUARANTINE'),
  -- From donation 2 (A+ RBC + Platelets expiring soon)
  ('80000000-0000-0000-0000-000000000002', 'BAG-LL-2026-0002-R', '70000000-0000-0000-0000-000000000002', 'A+', 'RED_BLOOD_CELLS', 250, (CURRENT_DATE - INTERVAL '18 days')::date,  (CURRENT_DATE + INTERVAL '24 days')::date,  'Tủ lạnh 4°C (A1)',       'QUARANTINE'),
  ('80000000-0000-0000-0000-000000000003', 'BAG-LL-2026-0002-T', '70000000-0000-0000-0000-000000000002', 'A+', 'PLATELETS',       150, (CURRENT_DATE - INTERVAL '2 days')::date,   (CURRENT_DATE + INTERVAL '3 days')::date,   'Máy lắc tiểu cầu 22°C',  'QUARANTINE'),
  -- From donation 3 (B+ RBC + Plasma)
  ('80000000-0000-0000-0000-000000000004', 'BAG-LL-2026-0003-R', '70000000-0000-0000-0000-000000000003', 'B+', 'RED_BLOOD_CELLS', 300, (CURRENT_DATE - INTERVAL '15 days')::date,  (CURRENT_DATE + INTERVAL '27 days')::date,  'Tủ lạnh 4°C (A2)',       'QUARANTINE'),
  ('80000000-0000-0000-0000-000000000005', 'BAG-LL-2026-0003-P', '70000000-0000-0000-0000-000000000003', 'B+', 'PLASMA',          220, (CURRENT_DATE - INTERVAL '15 days')::date,  (CURRENT_DATE + INTERVAL '350 days')::date, 'Kho lạnh sâu -30°C (B1)', 'QUARANTINE'),
  -- From donation 4 (O- Whole Blood - still in QUARANTINE waiting for Medical Staff lab test!)
  ('80000000-0000-0000-0000-000000000006', 'BAG-LL-2026-0004-W', '70000000-0000-0000-0000-000000000004', 'O-', 'WHOLE_BLOOD',     350, (CURRENT_DATE - INTERVAL '3 days')::date,   (CURRENT_DATE + INTERVAL '32 days')::date,  'Khu cách ly chờ KQ',     'QUARANTINE');

-- 10. LAB TESTS (Donations 1, 2, 3 pass -> units auto-released to AVAILABLE by trigger!)
INSERT INTO lab_tests (donation_id, tested_by, confirmed_blood_type, hiv_status, hbv_status, hcv_status, syphilis_status, malaria_status, notes) VALUES
  ('70000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'O+', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'Đạt tiêu chuẩn an toàn truyền máu'),
  ('70000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'A+', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'Đạt tiêu chuẩn an toàn truyền máu'),
  ('70000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'B+', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'Đạt tiêu chuẩn an toàn truyền máu');

-- 11. HOSPITAL BLOOD REQUESTS
INSERT INTO blood_requests (id, request_code, hospital_id, blood_type, component_type, units_requested, urgency, patient_name, patient_diagnosis, needed_by, status) VALUES
  ('90000000-0000-0000-0000-000000000001', 'REQ-202601', '20000000-0000-0000-0000-000000000001', 'A+', 'RED_BLOOD_CELLS', 1, 'EMERGENCY', 'Nguyễn Văn Bình', 'Chấn thương đa vùng mất máu cấp', NOW() + INTERVAL '4 hours', 'APPROVED'),
  ('90000000-0000-0000-0000-000000000002', 'REQ-202602', '20000000-0000-0000-0000-000000000002', 'B+', 'PLASMA',          1, 'URGENT',    'Trần Thị Thu',    'Rối loạn đông máu sau phẫu thuật', NOW() + INTERVAL '1 day',  'PENDING');

-- 12. INITIAL AUDIT LOGS
INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details) VALUES
  ('10000000-0000-0000-0000-000000000001', 'SYSTEM_SEEDED', 'system', 'lifelink', '{"message": "Khởi tạo dữ liệu mẫu hệ thống LifeLink"}');
