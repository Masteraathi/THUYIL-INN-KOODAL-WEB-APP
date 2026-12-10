-- ============================================================================
-- Thuyil Inn Koodal — Smart Backpacker Hostel Management System
-- Complete PostgreSQL Schema (28 Core Tables) + Row-Level Locking & Triggers
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

CREATE TABLE hostel_master (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(32) UNIQUE NOT NULL,
    name VARCHAR(160) NOT NULL,
    legal_name VARCHAR(200) NOT NULL,
    gstin VARCHAR(20),
    pan VARCHAR(20),
    address TEXT NOT NULL,
    city VARCHAR(80) NOT NULL,
    district VARCHAR(80) NOT NULL,
    state VARCHAR(80) NOT NULL,
    pin_code VARCHAR(12) NOT NULL,
    phone VARCHAR(24) NOT NULL,
    email VARCHAR(120) NOT NULL,
    police_station_name VARCHAR(160) NOT NULL,
    police_jurisdiction VARCHAR(160) NOT NULL,
    check_in_time VARCHAR(10) NOT NULL DEFAULT '13:00',
    check_out_time VARCHAR(10) NOT NULL DEFAULT '11:00',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE cabin_master (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hostel_id UUID NOT NULL REFERENCES hostel_master(id),
    code VARCHAR(16) UNIQUE NOT NULL,
    name VARCHAR(80) NOT NULL,
    floor_number INT NOT NULL DEFAULT 1,
    gender_rule VARCHAR(24) NOT NULL DEFAULT 'MIXED',
    capacity INT NOT NULL DEFAULT 8,
    position_x DOUBLE PRECISION NOT NULL DEFAULT 0,
    position_z DOUBLE PRECISION NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE bed_master (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cabin_id UUID NOT NULL REFERENCES cabin_master(id),
    bed_code VARCHAR(16) UNIQUE NOT NULL, -- C1-U1..C1-U4, C1-L1..C1-L4, C2-U1..C2-U4, C2-L1..C2-L4
    bunk_number INT NOT NULL,
    level VARCHAR(16) NOT NULL CHECK (level IN ('UPPER', 'LOWER')),
    base_tariff NUMERIC(10, 2) NOT NULL,
    operational_state VARCHAR(32) NOT NULL DEFAULT 'READY'
        CHECK (operational_state IN ('READY', 'CLEANING_PENDING', 'CLEANING_IN_PROGRESS', 'INSPECTION_PENDING', 'MAINTENANCE_BLOCKED')),
    pos_x DOUBLE PRECISION NOT NULL DEFAULT 0,
    pos_y DOUBLE PRECISION NOT NULL DEFAULT 0,
    pos_z DOUBLE PRECISION NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE guest_master (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    permanent_guest_code VARCHAR(32) UNIQUE NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    gender VARCHAR(16) NOT NULL CHECK (gender IN ('MALE', 'FEMALE', 'OTHER')),
    date_of_birth DATE,
    nationality VARCHAR(64) NOT NULL DEFAULT 'Indian',
    mobile VARCHAR(24) UNIQUE NOT NULL,
    email VARCHAR(120),
    address_line TEXT NOT NULL,
    city VARCHAR(80) NOT NULL,
    district VARCHAR(80) NOT NULL,
    state VARCHAR(80) NOT NULL,
    pin_code VARCHAR(12) NOT NULL,
    emergency_name VARCHAR(120),
    emergency_phone VARCHAR(24),
    id_type VARCHAR(32) NOT NULL CHECK (id_type IN ('AADHAAR', 'PASSPORT', 'VOTER_ID', 'DRIVING_LICENSE')),
    id_number_encrypted TEXT NOT NULL,
    id_number_masked VARCHAR(64) NOT NULL,
    verification_status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    verified_by_staff_id UUID,
    total_stays INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE guest_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    guest_id UUID NOT NULL REFERENCES guest_master(id),
    document_type VARCHAR(32) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    encrypted_storage_uri TEXT NOT NULL,
    checksum_sha256 VARCHAR(64) NOT NULL,
    uploaded_via VARCHAR(32) NOT NULL DEFAULT 'PORTAL',
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE booking_master (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_code VARCHAR(32) UNIQUE NOT NULL, -- HOST-YYMMDD-001
    source VARCHAR(40) NOT NULL,
    ota_reference VARCHAR(64),
    status VARCHAR(32) NOT NULL,
    primary_guest_name VARCHAR(160) NOT NULL,
    primary_mobile VARCHAR(24) NOT NULL,
    primary_email VARCHAR(120),
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    nights INT NOT NULL,
    bed_count INT NOT NULL DEFAULT 1,
    total_amount NUMERIC(12, 2) NOT NULL,
    tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    balance_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    ota_collection_mode VARCHAR(32) NOT NULL DEFAULT 'PAY_AT_PROPERTY',
    self_checkin_token VARCHAR(64) UNIQUE NOT NULL,
    self_checkin_status VARCHAR(24) NOT NULL DEFAULT 'NOT_STARTED',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE booking_guests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID NOT NULL REFERENCES booking_master(id),
    guest_id UUID NOT NULL REFERENCES guest_master(id),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    assigned_bed_id UUID REFERENCES bed_master(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (booking_id, guest_id)
);

CREATE TABLE bed_allocations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID NOT NULL REFERENCES booking_master(id),
    bed_id UUID NOT NULL REFERENCES bed_master(id),
    guest_id UUID NOT NULL REFERENCES guest_master(id),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    allocation_state VARCHAR(24) NOT NULL DEFAULT 'RESERVED'
        CHECK (allocation_state IN ('RESERVED', 'ACTIVE', 'TRANSFERRED', 'RELEASED', 'CANCELLED')),
    nightly_rate NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (end_date > start_date),
    -- Database-level double-booking prevention using GiST exclusion constraint
    EXCLUDE USING gist (
        bed_id WITH =,
        daterange(start_date, end_date, '[)') WITH &&
    ) WHERE (allocation_state IN ('RESERVED', 'ACTIVE'))
);

CREATE INDEX idx_bed_allocations_lookup ON bed_allocations (bed_id, start_date, end_date, allocation_state);

CREATE TABLE stay_extensions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID NOT NULL REFERENCES booking_master(id),
    guest_id UUID NOT NULL REFERENCES guest_master(id),
    previous_end_date DATE NOT NULL,
    requested_end_date DATE NOT NULL,
    extra_nights INT NOT NULL,
    extra_charge NUMERIC(10, 2) NOT NULL,
    same_bed_available BOOLEAN NOT NULL,
    assigned_bed_code VARCHAR(16) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    approved_by VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE bed_transfers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID NOT NULL REFERENCES booking_master(id),
    guest_id UUID NOT NULL REFERENCES guest_master(id),
    from_bed_id UUID NOT NULL REFERENCES bed_master(id),
    to_bed_id UUID NOT NULL REFERENCES bed_master(id),
    transfer_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reason TEXT NOT NULL,
    performed_by VARCHAR(120) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE checkin_checkout (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID NOT NULL REFERENCES booking_master(id),
    guest_id UUID NOT NULL REFERENCES guest_master(id),
    bed_code VARCHAR(16) NOT NULL,
    cabin_code VARCHAR(16) NOT NULL,
    actual_checkin TIMESTAMPTZ NOT NULL,
    actual_checkout TIMESTAMPTZ,
    checkin_method VARCHAR(24) NOT NULL DEFAULT 'RECEPTION',
    digital_signature TEXT,
    rules_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    verified_by_staff VARCHAR(120),
    checkout_by_staff VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_checkin_checkout_overlap ON checkin_checkout (actual_checkin, actual_checkout);

CREATE TABLE payment_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID NOT NULL REFERENCES booking_master(id),
    payment_type VARCHAR(24) NOT NULL,
    payment_mode VARCHAR(40) NOT NULL,
    collection_bucket VARCHAR(32) NOT NULL CHECK (collection_bucket IN ('PROPERTY_COLLECTION', 'OTA_SETTLEMENT')),
    amount NUMERIC(12, 2) NOT NULL,
    reference_number VARCHAR(80),
    received_by VARCHAR(120) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'CAPTURED',
    paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE receipt_master (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    receipt_number VARCHAR(32) UNIQUE NOT NULL,
    receipt_kind VARCHAR(24) NOT NULL,
    booking_id UUID NOT NULL REFERENCES booking_master(id),
    payment_id UUID NOT NULL REFERENCES payment_transactions(id),
    guest_name VARCHAR(160) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    payment_mode VARCHAR(40) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'ISSUED',
    void_reason TEXT,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoice_master (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number VARCHAR(32) UNIQUE NOT NULL,
    invoice_type VARCHAR(24) NOT NULL DEFAULT 'TAX_INVOICE',
    booking_id UUID NOT NULL REFERENCES booking_master(id),
    guest_name VARCHAR(160) NOT NULL,
    guest_gstin VARCHAR(20),
    sub_total NUMERIC(12, 2) NOT NULL,
    cgst_amount NUMERIC(12, 2) NOT NULL,
    sgst_amount NUMERIC(12, 2) NOT NULL,
    igst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    grand_total NUMERIC(12, 2) NOT NULL,
    is_immutable BOOLEAN NOT NULL DEFAULT TRUE,
    status VARCHAR(24) NOT NULL DEFAULT 'ISSUED',
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoice_master(id),
    description TEXT NOT NULL,
    hsn_sac_code VARCHAR(16) NOT NULL DEFAULT '996311',
    quantity INT NOT NULL,
    unit_price NUMERIC(10, 2) NOT NULL,
    tax_rate NUMERIC(5, 2) NOT NULL,
    line_total NUMERIC(12, 2) NOT NULL
);

CREATE TABLE credit_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    credit_note_number VARCHAR(32) UNIQUE NOT NULL,
    invoice_id UUID NOT NULL REFERENCES invoice_master(id),
    reason TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    gst_adjustment NUMERIC(12, 2) NOT NULL DEFAULT 0,
    issued_by VARCHAR(120) NOT NULL,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refund_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    refund_number VARCHAR(32) UNIQUE NOT NULL,
    booking_id UUID NOT NULL REFERENCES booking_master(id),
    credit_note_id UUID REFERENCES credit_notes(id),
    amount NUMERIC(12, 2) NOT NULL,
    refund_mode VARCHAR(40) NOT NULL,
    reason TEXT NOT NULL,
    approved_by VARCHAR(120) NOT NULL,
    refunded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE housekeeping_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bed_id UUID NOT NULL REFERENCES bed_master(id),
    task_type VARCHAR(32) NOT NULL DEFAULT 'CHECKOUT_TURNOVER',
    status VARCHAR(32) NOT NULL DEFAULT 'CLEANING_PENDING',
    assigned_to VARCHAR(120),
    inspected_by VARCHAR(120),
    checklist_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE maintenance_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bed_id UUID NOT NULL REFERENCES bed_master(id),
    category VARCHAR(40) NOT NULL,
    severity VARCHAR(24) NOT NULL DEFAULT 'HIGH',
    description TEXT NOT NULL,
    blocks_bed BOOLEAN NOT NULL DEFAULT TRUE,
    status VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    reported_by VARCHAR(120) NOT NULL,
    resolved_by VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    channel VARCHAR(24) NOT NULL,
    recipient VARCHAR(160) NOT NULL,
    template_key VARCHAR(64) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    message_body TEXT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'SENT',
    booking_code VARCHAR(32),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE police_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_code VARCHAR(40) UNIQUE NOT NULL,
    range_type VARCHAR(24) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    version_number INT NOT NULL DEFAULT 1,
    parent_report_id UUID REFERENCES police_reports(id),
    status VARCHAR(24) NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'GENERATED', 'SUBMITTED', 'CORRECTED')),
    total_guests INT NOT NULL DEFAULT 0,
    generated_by VARCHAR(120) NOT NULL,
    submitted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE police_report_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    police_report_id UUID NOT NULL REFERENCES police_reports(id),
    guest_id UUID NOT NULL REFERENCES guest_master(id),
    serial_number INT NOT NULL,
    guest_full_name VARCHAR(160) NOT NULL,
    id_type VARCHAR(32) NOT NULL,
    id_number_masked VARCHAR(64) NOT NULL,
    full_address TEXT NOT NULL,
    state VARCHAR(80) NOT NULL,
    district VARCHAR(80) NOT NULL,
    pin_code VARCHAR(12) NOT NULL,
    mobile VARCHAR(24) NOT NULL,
    cabin_bed_label VARCHAR(32) NOT NULL,
    actual_checkin TIMESTAMPTZ NOT NULL,
    actual_checkout TIMESTAMPTZ
);

CREATE TABLE staff_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hostel_id UUID NOT NULL REFERENCES hostel_master(id),
    staff_code VARCHAR(24) UNIQUE NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    phone VARCHAR(24) NOT NULL,
    role_name VARCHAR(32) NOT NULL CHECK (role_name IN ('OWNER_ADMIN', 'RECEPTION', 'HOUSEKEEPING')),
    password_hash TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE roles_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_name VARCHAR(32) NOT NULL,
    module_key VARCHAR(48) NOT NULL,
    can_view BOOLEAN NOT NULL DEFAULT FALSE,
    can_create BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit BOOLEAN NOT NULL DEFAULT FALSE,
    can_approve BOOLEAN NOT NULL DEFAULT FALSE,
    can_decrypt_id BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (role_name, module_key)
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id VARCHAR(64) NOT NULL,
    actor_name VARCHAR(160) NOT NULL,
    actor_role VARCHAR(32) NOT NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(48) NOT NULL,
    entity_id VARCHAR(64) NOT NULL,
    details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address VARCHAR(45) NOT NULL DEFAULT '127.0.0.1',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    expense_code VARCHAR(32) UNIQUE NOT NULL,
    category VARCHAR(48) NOT NULL,
    description TEXT NOT NULL,
    amount NUMERIC(10, 2) NOT NULL,
    payment_mode VARCHAR(32) NOT NULL,
    recorded_by VARCHAR(120) NOT NULL,
    expense_date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tax_configuration (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hostel_id UUID NOT NULL REFERENCES hostel_master(id),
    tax_name VARCHAR(80) NOT NULL,
    hsn_sac_code VARCHAR(16) NOT NULL,
    min_tariff NUMERIC(10, 2) NOT NULL,
    max_tariff NUMERIC(10, 2) NOT NULL,
    cgst_rate NUMERIC(5, 2) NOT NULL,
    sgst_rate NUMERIC(5, 2) NOT NULL,
    igst_rate NUMERIC(5, 2) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE document_sequences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    prefix VARCHAR(16) NOT NULL,
    fiscal_year VARCHAR(16) NOT NULL,
    current_number INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (prefix, fiscal_year)
);

-- ============================================================================
-- Non-editable issued invoice enforcement trigger
-- ============================================================================
CREATE OR REPLACE FUNCTION prevent_issued_invoice_mutation()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.is_immutable = TRUE AND (
        NEW.sub_total <> OLD.sub_total OR
        NEW.cgst_amount <> OLD.cgst_amount OR
        NEW.sgst_amount <> OLD.sgst_amount OR
        NEW.igst_amount <> OLD.igst_amount OR
        NEW.grand_total <> OLD.grand_total OR
        NEW.invoice_number <> OLD.invoice_number
    ) THEN
        RAISE EXCEPTION 'Issued invoices are immutable; issue a Credit Note or Supplementary Invoice instead.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_invoice_immutable
BEFORE UPDATE ON invoice_master
FOR EACH ROW
EXECUTE FUNCTION prevent_issued_invoice_mutation();

-- ============================================================================
-- Row-level locked bed allocation function
-- ============================================================================
CREATE OR REPLACE FUNCTION allocate_bed_locked(
    p_booking_id UUID,
    p_bed_id UUID,
    p_guest_id UUID,
    p_start_date DATE,
    p_end_date DATE,
    p_nightly_rate NUMERIC,
    p_state VARCHAR DEFAULT 'RESERVED'
) RETURNS UUID AS $$
DECLARE
    v_op_state VARCHAR;
    v_conflict_count INT;
    v_alloc_id UUID;
BEGIN
    -- Lock the target bed row so concurrent transactions serialize cleanly
    SELECT operational_state INTO v_op_state
    FROM bed_master
    WHERE id = p_bed_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Bed % not found', p_bed_id;
    END IF;

    IF v_op_state = 'MAINTENANCE_BLOCKED' THEN
        RAISE EXCEPTION 'Bed % is blocked for maintenance', p_bed_id;
    END IF;

    IF p_state = 'ACTIVE' AND v_op_state <> 'READY' THEN
        RAISE EXCEPTION 'Bed % must be clean and inspected (READY) before check-in (current: %)', p_bed_id, v_op_state;
    END IF;

    SELECT COUNT(*) INTO v_conflict_count
    FROM bed_allocations
    WHERE bed_id = p_bed_id
      AND allocation_state IN ('RESERVED', 'ACTIVE')
      AND daterange(start_date, end_date, '[)') && daterange(p_start_date, p_end_date, '[)');

    IF v_conflict_count > 0 THEN
        RAISE EXCEPTION 'Double-booking prevented: Bed % already allocated for overlapping dates', p_bed_id;
    END IF;

    INSERT INTO bed_allocations (booking_id, bed_id, guest_id, start_date, end_date, allocation_state, nightly_rate)
    VALUES (p_booking_id, p_bed_id, p_guest_id, p_start_date, p_end_date, p_state, p_nightly_rate)
    RETURNING id INTO v_alloc_id;

    RETURN v_alloc_id;
END;
$$ LANGUAGE plpgsql;
