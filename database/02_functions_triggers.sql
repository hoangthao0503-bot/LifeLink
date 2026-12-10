-- ============================================================================
-- LifeLink Blood Donor Management System - Functions, Triggers & Views
-- ============================================================================

-- 1. Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION fn_update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

CREATE TRIGGER trg_donor_profiles_updated_at BEFORE UPDATE ON donor_profiles
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

CREATE TRIGGER trg_staff_profiles_updated_at BEFORE UPDATE ON staff_profiles
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

CREATE TRIGGER trg_hospitals_updated_at BEFORE UPDATE ON hospitals
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

CREATE TRIGGER trg_campaigns_updated_at BEFORE UPDATE ON campaigns
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

CREATE TRIGGER trg_appointments_updated_at BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

CREATE TRIGGER trg_blood_units_updated_at BEFORE UPDATE ON blood_units
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

CREATE TRIGGER trg_blood_requests_updated_at BEFORE UPDATE ON blood_requests
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

-- 2. Enforce donor eligibility (84-day interval & deferral check) before booking
CREATE OR REPLACE FUNCTION fn_check_donor_eligibility_before_appointment()
RETURNS TRIGGER AS $$
DECLARE
    v_donor RECORD;
    v_min_age_date DATE;
BEGIN
    SELECT date_of_birth, last_donation_date, is_permanently_deferred, deferred_until
    INTO v_donor
    FROM donor_profiles
    WHERE id = NEW.donor_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Không tìm thấy hồ sơ người hiến máu';
    END IF;

    v_min_age_date := (NEW.scheduled_at::date - INTERVAL '18 years')::date;
    IF v_donor.date_of_birth > v_min_age_date THEN
        RAISE EXCEPTION 'Người hiến máu phải đủ 18 tuổi trở lên';
    END IF;

    IF v_donor.is_permanently_deferred THEN
        RAISE EXCEPTION 'Người hiến máu đang thuộc diện tạm hoãn vĩnh viễn';
    END IF;

    IF v_donor.deferred_until IS NOT NULL AND v_donor.deferred_until > NEW.scheduled_at::date THEN
        RAISE EXCEPTION 'Người hiến máu đang trong thời gian tạm hoãn đến ngày %', v_donor.deferred_until;
    END IF;

    IF v_donor.last_donation_date IS NOT NULL
       AND (v_donor.last_donation_date + INTERVAL '84 days')::date > NEW.scheduled_at::date THEN
        RAISE EXCEPTION 'Chưa đủ 84 ngày kể từ lần hiến máu gần nhất (%). Ngày đủ điều kiện: %',
            v_donor.last_donation_date,
            (v_donor.last_donation_date + INTERVAL '84 days')::date;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_donor_eligibility
    BEFORE INSERT ON appointments
    FOR EACH ROW
    EXECUTE FUNCTION fn_check_donor_eligibility_before_appointment();

-- 3. Update donor profile & appointment status when a donation is recorded
CREATE OR REPLACE FUNCTION fn_on_donation_recorded()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE donor_profiles
    SET last_donation_date = NEW.donated_at::date,
        total_donations = total_donations + 1
    WHERE id = NEW.donor_id;

    UPDATE appointments
    SET status = 'COMPLETED'
    WHERE id = NEW.appointment_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_on_donation_recorded
    AFTER INSERT ON donations
    FOR EACH ROW
    EXECUTE FUNCTION fn_on_donation_recorded();

-- 4. Log blood unit collection automatically
CREATE OR REPLACE FUNCTION fn_on_blood_unit_created()
RETURNS TRIGGER AS $$
DECLARE
    v_collected_by UUID;
BEGIN
    SELECT collected_by INTO v_collected_by
    FROM donations
    WHERE id = NEW.donation_id;

    INSERT INTO inventory_transactions (blood_unit_id, transaction_type, performed_by, notes)
    VALUES (NEW.id, 'COLLECTION', v_collected_by, 'Nhập kho chờ xét nghiệm từ thu nhận máu');

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_on_blood_unit_created
    AFTER INSERT ON blood_units
    FOR EACH ROW
    EXECUTE FUNCTION fn_on_blood_unit_created();

-- 5. Lab test finalization: compute safety flag and release/discard blood units
CREATE OR REPLACE FUNCTION fn_compute_lab_test_safety()
RETURNS TRIGGER AS $$
BEGIN
    NEW.is_safe_for_use := (
        NEW.confirmed_blood_type <> 'UNKNOWN' AND
        NEW.hiv_status = 'NEGATIVE' AND
        NEW.hbv_status = 'NEGATIVE' AND
        NEW.hcv_status = 'NEGATIVE' AND
        NEW.syphilis_status = 'NEGATIVE' AND
        NEW.malaria_status = 'NEGATIVE'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_compute_lab_test_safety
    BEFORE INSERT OR UPDATE ON lab_tests
    FOR EACH ROW
    EXECUTE FUNCTION fn_compute_lab_test_safety();

CREATE OR REPLACE FUNCTION fn_on_lab_test_finalized()
RETURNS TRIGGER AS $$
DECLARE
    v_donor_id UUID;
    v_unit RECORD;
    v_any_positive BOOLEAN;
    v_all_negative BOOLEAN;
BEGIN
    SELECT donor_id INTO v_donor_id FROM donations WHERE id = NEW.donation_id;

    IF NEW.confirmed_blood_type <> 'UNKNOWN' THEN
        UPDATE donor_profiles
        SET blood_type = NEW.confirmed_blood_type
        WHERE id = v_donor_id;
    END IF;

    v_any_positive := (
        NEW.hiv_status = 'POSITIVE' OR
        NEW.hbv_status = 'POSITIVE' OR
        NEW.hcv_status = 'POSITIVE' OR
        NEW.syphilis_status = 'POSITIVE' OR
        NEW.malaria_status = 'POSITIVE'
    );

    v_all_negative := (
        NEW.hiv_status = 'NEGATIVE' AND
        NEW.hbv_status = 'NEGATIVE' AND
        NEW.hcv_status = 'NEGATIVE' AND
        NEW.syphilis_status = 'NEGATIVE' AND
        NEW.malaria_status = 'NEGATIVE'
    );

    IF v_any_positive THEN
        FOR v_unit IN
            SELECT id FROM blood_units WHERE donation_id = NEW.donation_id AND status = 'QUARANTINE'
        LOOP
            UPDATE blood_units
            SET status = 'DISCARDED',
                blood_type = NEW.confirmed_blood_type
            WHERE id = v_unit.id;

            INSERT INTO inventory_transactions (blood_unit_id, transaction_type, performed_by, notes)
            VALUES (v_unit.id, 'DISCARD', NEW.tested_by, 'Hủy túi máu do kết quả xét nghiệm sàng lọc dương tính');
        END LOOP;

        UPDATE donor_profiles
        SET is_permanently_deferred = TRUE,
            deferral_reason = 'Kết quả xét nghiệm sàng lọc máu dương tính - cần tư vấn y tế'
        WHERE id = v_donor_id;

    ELSIF v_all_negative AND NEW.confirmed_blood_type <> 'UNKNOWN' THEN
        FOR v_unit IN
            SELECT id FROM blood_units WHERE donation_id = NEW.donation_id AND status = 'QUARANTINE'
        LOOP
            UPDATE blood_units
            SET status = 'AVAILABLE',
                blood_type = NEW.confirmed_blood_type
            WHERE id = v_unit.id;

            INSERT INTO inventory_transactions (blood_unit_id, transaction_type, performed_by, notes)
            VALUES (v_unit.id, 'RELEASE', NEW.tested_by, 'Đạt chuẩn xét nghiệm an toàn - sẵn sàng cấp phát');
        END LOOP;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_on_lab_test_finalized
    AFTER INSERT OR UPDATE ON lab_tests
    FOR EACH ROW
    EXECUTE FUNCTION fn_on_lab_test_finalized();

-- 6. Helper function: Check ABO/Rh RBC compatibility
CREATE OR REPLACE FUNCTION fn_is_blood_compatible(
    p_donor_type blood_group,
    p_recipient_type blood_group
) RETURNS BOOLEAN AS $$
BEGIN
    IF p_donor_type = 'UNKNOWN' OR p_recipient_type = 'UNKNOWN' THEN
        RETURN FALSE;
    END IF;

    IF p_donor_type = p_recipient_type THEN
        RETURN TRUE;
    END IF;

    RETURN CASE p_recipient_type
        WHEN 'AB+' THEN TRUE
        WHEN 'AB-' THEN p_donor_type IN ('O-', 'A-', 'B-', 'AB-')
        WHEN 'A+'  THEN p_donor_type IN ('O-', 'O+', 'A-', 'A+')
        WHEN 'A-'  THEN p_donor_type IN ('O-', 'A-')
        WHEN 'B+'  THEN p_donor_type IN ('O-', 'O+', 'B-', 'B+')
        WHEN 'B-'  THEN p_donor_type IN ('O-', 'B-')
        WHEN 'O+'  THEN p_donor_type IN ('O-', 'O+')
        WHEN 'O-'  THEN p_donor_type = 'O-'
        ELSE FALSE
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 7. FEFO Blood Unit Allocation & Issue Procedure
CREATE OR REPLACE FUNCTION fn_issue_blood_units_fefo(
    p_request_id UUID,
    p_performed_by UUID,
    p_max_units INTEGER DEFAULT NULL
) RETURNS INTEGER AS $$
DECLARE
    v_req RECORD;
    v_needed INTEGER;
    v_allocated INTEGER := 0;
    v_unit RECORD;
BEGIN
    SELECT * INTO v_req FROM blood_requests WHERE id = p_request_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Không tìm thấy yêu cầu cấp phát máu';
    END IF;

    IF v_req.status IN ('FULFILLED', 'REJECTED', 'CANCELLED') THEN
        RAISE EXCEPTION 'Yêu cầu cấp phát máu đã đóng (%)', v_req.status;
    END IF;

    v_needed := v_req.units_requested - v_req.units_fulfilled;
    IF p_max_units IS NOT NULL AND p_max_units < v_needed THEN
        v_needed := p_max_units;
    END IF;

    IF v_needed <= 0 THEN
        RETURN 0;
    END IF;

    FOR v_unit IN
        SELECT id
        FROM blood_units
        WHERE status = 'AVAILABLE'
          AND component_type = v_req.component_type
          AND expiry_date >= CURRENT_DATE
          AND fn_is_blood_compatible(blood_type, v_req.blood_type)
        ORDER BY
            CASE WHEN blood_type = v_req.blood_type THEN 0 ELSE 1 END,
            expiry_date ASC,
            created_at ASC
        LIMIT v_needed
        FOR UPDATE SKIP LOCKED
    LOOP
        UPDATE blood_units
        SET status = 'ISSUED',
            reserved_request_id = p_request_id
        WHERE id = v_unit.id;

        INSERT INTO inventory_transactions (blood_unit_id, request_id, transaction_type, performed_by, notes)
        VALUES (v_unit.id, p_request_id, 'ISSUE', p_performed_by,
                'Xuất kho theo nguyên tắc FEFO cho yêu cầu ' || v_req.request_code);

        v_allocated := v_allocated + 1;
    END LOOP;

    IF v_allocated > 0 THEN
        UPDATE blood_requests
        SET units_fulfilled = units_fulfilled + v_allocated,
            reviewed_by = p_performed_by,
            status = CASE
                WHEN units_fulfilled + v_allocated >= units_requested THEN 'FULFILLED'::request_status
                ELSE 'PARTIALLY_FULFILLED'::request_status
            END
        WHERE id = p_request_id;
    END IF;

    RETURN v_allocated;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 8. REPORTING VIEWS
-- ============================================================================

-- Inventory summary by blood type & component
CREATE OR REPLACE VIEW v_blood_inventory_summary AS
SELECT
    blood_type,
    component_type,
    COUNT(*) FILTER (WHERE status = 'AVAILABLE' AND expiry_date >= CURRENT_DATE) AS available_units,
    COALESCE(SUM(volume_ml) FILTER (WHERE status = 'AVAILABLE' AND expiry_date >= CURRENT_DATE), 0) AS available_volume_ml,
    COUNT(*) FILTER (WHERE status = 'QUARANTINE') AS quarantine_units,
    COUNT(*) FILTER (WHERE status = 'AVAILABLE' AND expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '7 days')::date) AS expiring_soon_units,
    COUNT(*) FILTER (WHERE status = 'ISSUED') AS issued_units
FROM blood_units
GROUP BY blood_type, component_type;

-- Donor eligibility view
CREATE OR REPLACE VIEW v_donor_eligibility AS
SELECT
    dp.id AS donor_id,
    u.id AS user_id,
    u.full_name,
    u.email,
    u.phone,
    dp.national_id,
    dp.blood_type,
    dp.last_donation_date,
    dp.total_donations,
    dp.is_permanently_deferred,
    dp.deferred_until,
    CASE
        WHEN dp.last_donation_date IS NULL THEN CURRENT_DATE
        ELSE (dp.last_donation_date + INTERVAL '84 days')::date
    END AS next_eligible_date,
    (
        NOT dp.is_permanently_deferred
        AND (dp.deferred_until IS NULL OR dp.deferred_until <= CURRENT_DATE)
        AND (dp.last_donation_date IS NULL OR (dp.last_donation_date + INTERVAL '84 days')::date <= CURRENT_DATE)
    ) AS is_eligible_now
FROM donor_profiles dp
JOIN users u ON u.id = dp.user_id;

-- Campaign statistics view
CREATE OR REPLACE VIEW v_campaign_statistics AS
SELECT
    c.id,
    c.title,
    c.location_name,
    c.start_date,
    c.end_date,
    c.target_units,
    c.status,
    COUNT(DISTINCT a.id) FILTER (WHERE a.status <> 'CANCELLED') AS total_registered,
    COUNT(DISTINCT d.id) AS total_donations,
    COALESCE(SUM(d.volume_ml), 0) AS total_volume_ml
FROM campaigns c
LEFT JOIN appointments a ON a.campaign_id = c.id
LEFT JOIN donations d ON d.campaign_id = c.id
GROUP BY c.id;
