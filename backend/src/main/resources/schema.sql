CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(60) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'collector',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'collector';

CREATE TABLE IF NOT EXISTS companies (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    npwp VARCHAR(30),
    credit_limit NUMERIC(18, 2) NOT NULL DEFAULT 0,
    payment_score VARCHAR(20) NOT NULL DEFAULT 'good'
);

CREATE TABLE IF NOT EXISTS company_branches (
    id BIGSERIAL PRIMARY KEY,
    company_id BIGINT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    branch_name VARCHAR(120) NOT NULL,
    full_address TEXT NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS company_contacts (
    id BIGSERIAL PRIMARY KEY,
    company_id BIGINT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    company_branch_id BIGINT REFERENCES company_branches(id) ON DELETE SET NULL,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(120),
    whatsapp_number VARCHAR(30),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS invoices (
    type_id VARCHAR(2) NOT NULL,
    invoice_id BIGINT NOT NULL,
    invoice_no VARCHAR(50) NOT NULL,
    invoice_date DATE NOT NULL,
    term_of_payment_value INT NOT NULL DEFAULT 0,
    customer_name VARCHAR(150) NOT NULL,
    grand_price NUMERIC(18, 2) NOT NULL,
    down_payment NUMERIC(18, 2) NOT NULL DEFAULT 0,
    remaining_balance NUMERIC(18, 2) NOT NULL,
    marketing_name VARCHAR(100),
    company_id BIGINT REFERENCES companies(id),
    company_contact_id BIGINT REFERENCES company_contacts(id),
    company_branch_id BIGINT REFERENCES company_branches(id),
    tax_status VARCHAR(20) NOT NULL DEFAULT 'non_active',
    tax_invoice_no VARCHAR(60),
    tax_activated_date DATE,
    due_date DATE,
    collection_status_id VARCHAR(2) NOT NULL DEFAULT '01',
    action_date DATE,
    PRIMARY KEY (type_id, invoice_id)
);

CREATE TABLE IF NOT EXISTS payments (
    id BIGSERIAL PRIMARY KEY,
    payment_no VARCHAR(50) NOT NULL UNIQUE,
    payment_date DATE NOT NULL,
    company_id BIGINT NOT NULL REFERENCES companies(id),
    total_amount NUMERIC(18, 2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    reference_no VARCHAR(100),
    proof_url TEXT,
    created_by_user_id VARCHAR(60) NOT NULL,
    created_by_name VARCHAR(120) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_allocations (
    id BIGSERIAL PRIMARY KEY,
    payment_id BIGINT NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    invoice_type_id VARCHAR(2) NOT NULL,
    invoice_id BIGINT NOT NULL,
    allocated_amount NUMERIC(18, 2) NOT NULL,
    FOREIGN KEY (invoice_type_id, invoice_id) REFERENCES invoices(type_id, invoice_id)
);

CREATE TABLE IF NOT EXISTS activity_logs (
    id BIGSERIAL PRIMARY KEY,
    invoice_type_id VARCHAR(2) NOT NULL,
    invoice_id BIGINT NOT NULL,
    company_id BIGINT REFERENCES companies(id),
    user_id VARCHAR(60) NOT NULL,
    user_name VARCHAR(120) NOT NULL,
    call_status_id VARCHAR(2),
    collection_status_id VARCHAR(2),
    action_date DATE,
    note TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    FOREIGN KEY (invoice_type_id, invoice_id) REFERENCES invoices(type_id, invoice_id)
);

CREATE INDEX IF NOT EXISTS idx_invoices_collecting
    ON invoices (tax_status, collection_status_id, remaining_balance);

CREATE INDEX IF NOT EXISTS idx_logs_invoice_latest
    ON activity_logs (invoice_type_id, invoice_id, created_at DESC);
