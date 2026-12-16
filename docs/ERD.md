# Entity Relationship Diagram (ERD) — FinanceDesk

This document describes the PostgreSQL relational schema defined in [`backend/src/main/resources/schema.sql`](../backend/src/main/resources/schema.sql) for the **FinanceDesk Accounts Receivable & Collecting System**.

```mermaid
erDiagram
    users {
        BIGSERIAL id PK "Primary key"
        VARCHAR username UK "VARCHAR(60) NOT NULL UNIQUE"
        VARCHAR full_name "VARCHAR(120) NOT NULL"
        VARCHAR password_hash "VARCHAR(255) NOT NULL (BCrypt)"
        VARCHAR role "VARCHAR(20) NOT NULL DEFAULT 'collector' ('admin' | 'collector')"
        TIMESTAMP created_at "NOT NULL DEFAULT NOW()"
    }

    companies {
        BIGSERIAL id PK "Primary key"
        VARCHAR name UK "VARCHAR(150) NOT NULL UNIQUE"
        VARCHAR npwp "VARCHAR(30)"
        NUMERIC credit_limit "NUMERIC(18,2) NOT NULL DEFAULT 0"
        VARCHAR payment_score "VARCHAR(20) NOT NULL DEFAULT 'good'"
    }

    company_branches {
        BIGSERIAL id PK "Primary key"
        BIGINT company_id FK "REFERENCES companies(id) ON DELETE CASCADE"
        VARCHAR branch_name "VARCHAR(120) NOT NULL"
        TEXT full_address "NOT NULL"
        BOOLEAN is_primary "NOT NULL DEFAULT FALSE"
    }

    company_contacts {
        BIGSERIAL id PK "Primary key"
        BIGINT company_id FK "REFERENCES companies(id) ON DELETE CASCADE"
        BIGINT company_branch_id FK "REFERENCES company_branches(id) ON DELETE SET NULL"
        VARCHAR name "VARCHAR(120) NOT NULL"
        VARCHAR email "VARCHAR(120)"
        VARCHAR whatsapp_number "VARCHAR(30)"
        BOOLEAN is_primary "NOT NULL DEFAULT FALSE"
    }

    invoices {
        VARCHAR type_id PK "VARCHAR(2) NOT NULL (Composite PK)"
        BIGINT invoice_id PK "BIGINT NOT NULL (Composite PK)"
        VARCHAR invoice_no "VARCHAR(50) NOT NULL"
        DATE invoice_date "NOT NULL"
        INT term_of_payment_value "INT NOT NULL DEFAULT 0"
        VARCHAR customer_name "VARCHAR(150) NOT NULL"
        NUMERIC grand_price "NUMERIC(18,2) NOT NULL"
        NUMERIC down_payment "NUMERIC(18,2) NOT NULL DEFAULT 0"
        NUMERIC remaining_balance "NUMERIC(18,2) NOT NULL"
        VARCHAR marketing_name "VARCHAR(100)"
        BIGINT company_id FK "REFERENCES companies(id)"
        BIGINT company_contact_id FK "REFERENCES company_contacts(id)"
        BIGINT company_branch_id FK "REFERENCES company_branches(id)"
        VARCHAR tax_status "VARCHAR(20) NOT NULL DEFAULT 'non_active'"
        VARCHAR tax_invoice_no "VARCHAR(60)"
        DATE tax_activated_date "Nullable"
        DATE due_date "Nullable"
        VARCHAR collection_status_id "VARCHAR(2) NOT NULL DEFAULT '01'"
        DATE action_date "Nullable"
    }

    payments {
        BIGSERIAL id PK "Primary key"
        VARCHAR payment_no UK "VARCHAR(50) NOT NULL UNIQUE"
        DATE payment_date "NOT NULL"
        BIGINT company_id FK "REFERENCES companies(id)"
        NUMERIC total_amount "NUMERIC(18,2) NOT NULL"
        VARCHAR payment_method "VARCHAR(50) NOT NULL"
        VARCHAR reference_no "VARCHAR(100)"
        TEXT proof_url "Nullable"
        VARCHAR created_by_user_id "VARCHAR(60) NOT NULL (User ID snapshot)"
        VARCHAR created_by_name "VARCHAR(120) NOT NULL (Full name snapshot)"
        TIMESTAMP created_at "NOT NULL DEFAULT NOW()"
    }

    payment_allocations {
        BIGSERIAL id PK "Primary key"
        BIGINT payment_id FK "REFERENCES payments(id) ON DELETE CASCADE"
        VARCHAR invoice_type_id FK "VARCHAR(2) NOT NULL (Composite FK)"
        BIGINT invoice_id FK "BIGINT NOT NULL (Composite FK)"
        NUMERIC allocated_amount "NUMERIC(18,2) NOT NULL"
    }

    activity_logs {
        BIGSERIAL id PK "Primary key"
        VARCHAR invoice_type_id FK "VARCHAR(2) NOT NULL (Composite FK)"
        BIGINT invoice_id FK "BIGINT NOT NULL (Composite FK)"
        BIGINT company_id FK "REFERENCES companies(id)"
        VARCHAR user_id "VARCHAR(60) NOT NULL (User ID snapshot)"
        VARCHAR user_name "VARCHAR(120) NOT NULL (Full name snapshot)"
        VARCHAR call_status_id "VARCHAR(2)"
        VARCHAR collection_status_id "VARCHAR(2)"
        DATE action_date "Nullable"
        TEXT note "NOT NULL"
        TIMESTAMP created_at "NOT NULL DEFAULT NOW()"
    }

    companies ||--o{ company_branches : "has branches"
    companies ||--o{ company_contacts : "has contacts"
    company_branches |o--o{ company_contacts : "assigned branch"
    companies |o--o{ invoices : "billed to"
    company_contacts |o--o{ invoices : "primary PIC"
    company_branches |o--o{ invoices : "delivery/billing branch"
    companies ||--o{ payments : "remits"
    payments ||--|{ payment_allocations : "splits across"
    invoices ||--o{ payment_allocations : "settled by"
    invoices ||--o{ activity_logs : "tracked by"
    companies |o--o{ activity_logs : "audit context"
    users ||..o{ payments : "recorded by (snapshot)"
    users ||..o{ activity_logs : "logged by (snapshot)"
```

## Design Highlights

- **Composite Primary Key on Invoices (`type_id`, `invoice_id`)**: Preserves ERP/accounting document typing (e.g., `SI-101`) while ensuring uniqueness across invoice series. Both `payment_allocations` and `activity_logs` reference invoices through the composite foreign key `(invoice_type_id, invoice_id)`.
- **Many-to-Many Payment Allocation (`payment_allocations`)**: A single customer payment (`payments`) can settle multiple invoices or record partial down payments (`allocated_amount`), updating each invoice's `remaining_balance` and `collection_status_id` (`08` Partially Paid / `09` Paid).
- **Tax Activation Clock**: Invoices start with `tax_status = 'non_active'`. Activating Faktur Pajak records `tax_invoice_no` and `tax_activated_date`, computes `due_date = tax_activated_date + term_of_payment_value`, and moves the invoice into active Collections.
- **Immutable User Audit Snapshots**: `payments` (`created_by_user_id`, `created_by_name`) and `activity_logs` (`user_id`, `user_name`) store the authenticated user's ID and full name at write time (shown as dashed lines in the ERD) so historical audit trails remain intact.

## Role Permissions (`users.role`)

| Role | View All 5 Screens (incl. Invoices & Tax) | Log Follow-Ups, Disputes & Payments | Activate / Edit Tax Invoice | Write-Off (`11`) & Write-Off Menu |
| --- | --- | --- | --- | --- |
| `admin` | Yes | Yes | Yes | Yes |
| `collector` | Yes (Invoices & Tax read-only for tax actions) | Yes | No (`403 Forbidden`) | No (hidden in UI & `403 Forbidden`) |

## Relationships & Constraints

| Parent Table | Child Table | Cardinality | Key Mapping | On Delete |
| --- | --- | --- | --- | --- |
| `companies` | `company_branches` | `1 : N` | `company_branches.company_id -> companies.id` | `CASCADE` |
| `companies` | `company_contacts` | `1 : N` | `company_contacts.company_id -> companies.id` | `CASCADE` |
| `company_branches` | `company_contacts` | `0..1 : N` | `company_contacts.company_branch_id -> company_branches.id` | `SET NULL` |
| `companies` | `invoices` | `0..1 : N` | `invoices.company_id -> companies.id` | `RESTRICT` (default) |
| `company_contacts` | `invoices` | `0..1 : N` | `invoices.company_contact_id -> company_contacts.id` | `RESTRICT` (default) |
| `company_branches` | `invoices` | `0..1 : N` | `invoices.company_branch_id -> company_branches.id` | `RESTRICT` (default) |
| `companies` | `payments` | `1 : N` | `payments.company_id -> companies.id` | `RESTRICT` (default) |
| `payments` | `payment_allocations` | `1 : 1..N` | `payment_allocations.payment_id -> payments.id` | `CASCADE` |
| `invoices` | `payment_allocations` | `1 : N` | `(invoice_type_id, invoice_id) -> (type_id, invoice_id)` | `RESTRICT` (default) |
| `invoices` | `activity_logs` | `1 : N` | `(invoice_type_id, invoice_id) -> (type_id, invoice_id)` | `RESTRICT` (default) |
| `companies` | `activity_logs` | `0..1 : N` | `activity_logs.company_id -> companies.id` | `RESTRICT` (default) |
| `users` | `payments` | `1 : N` *(app snapshot)* | `payments.created_by_user_id` / `created_by_name` | — |
| `users` | `activity_logs` | `1 : N` *(app snapshot)* | `activity_logs.user_id` / `user_name` | — |

## Database Indexes

| Index Name | Table | Columns | Purpose |
| --- | --- | --- | --- |
| `idx_invoices_collecting` | `invoices` | `(tax_status, collection_status_id, remaining_balance)` | Speeds up active collectible invoice queries |
| `idx_logs_invoice_latest` | `activity_logs` | `(invoice_type_id, invoice_id, created_at DESC)` | Speeds up latest follow-up log retrieval per invoice |

## Status Code Reference

- **`tax_status`**: `non_active` (not yet in collections), `active` (Faktur Pajak activated; payment clock started).
- **`call_status_id`**: `1` Phone Call, `2` WhatsApp, `3` Email, `4` SMS, `5` Visit, `6` Official Letter, `7` Third Party Contact, `8` Other.
- **`collection_status_id`**: `01` Invoice submission, `02` Negotiating, `03` Unreachable, `04` Promise to Pay, `05` Invalid Contact, `06` Disputed, `07` Warning Letter, `08` Partially Paid, `09` Paid, `10` Legal Action, `11` Write-Off.
