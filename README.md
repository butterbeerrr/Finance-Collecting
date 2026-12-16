# FinanceDesk — Accounts Receivable & Collecting System

A standalone full-stack **Accounts Receivable & Finance Collecting System** built for university project submission. It manages tax invoice activation, 6-bucket receivables aging, collection follow-up logs, multi-invoice payment allocations, and customer credit limits using a composite invoice key `(type_id, invoice_id)`.

## Key Features

- **5-View Interface**:
  1. **Dashboard**: Live receivables KPIs, clickable 6-bucket aging summary, monthly invoiced vs. collected chart, and today's Promise-to-Pay (PTP) queue.
  2. **Collections**: Active tax invoices with remaining balance > 0, bucket/status/marketing/PTP filters, dispute flagging, WhatsApp reminder links, and follow-up activity drawer.
  3. **Payments**: Incoming payment ledger supporting 1-payment-to-many-invoices allocation and partial down payments (DP) with oldest-first auto-allocation.
  4. **Invoices & Tax**: Master invoice registry with bulk/single Faktur Pajak activation (starting the payment term clock) and tax date editing.
  5. **Customers & Credit**: Payment score tiers, credit limit utilization bars, multi-contact and multi-branch views, and company transaction history.
- **Standalone Authentication & Role Access**: BCrypt password hashing and stateless JWT authentication (`POST /api/auth/login`, `GET /api/auth/me`) protecting all `/api/**` endpoints, with automatic attribution of logged-in user `id` and `full_name` on payments and follow-up logs. All authenticated users can view all 5 screens (including **Invoices & Tax**), log follow-ups, and record payments; only `admin` users can activate/edit Tax Invoices or perform/view **Write-Off** (`11`).
- **Offline Seed Data**: Automatically initializes schema and fictional Indonesian B2B customer, invoice, payment, and activity log data on startup.

## Tech Stack

- **Frontend**: React 18, Tailwind CSS, Vite, Axios, Chart.js, Lucide Icons
- **Backend**: Java 21, Spring Boot 3, Spring Security (BCrypt + JWT), Spring Data JPA
- **Database**: PostgreSQL (`finance_uni`)

## Database Schema & ERD

The PostgreSQL schema consists of 8 tables (`users`, `companies`, `company_branches`, `company_contacts`, `invoices`, `payments`, `payment_allocations`, and `activity_logs`), centered on the composite invoice key `(type_id, invoice_id)` and multi-invoice payment allocations.

See the full Mermaid diagram, foreign key constraints, indexes, and status code reference in [docs/ERD.md](docs/ERD.md).

## Local Setup (4 Steps)

1. **Create the PostgreSQL database**:
   ```sql
   CREATE DATABASE finance_uni;
   ```

2. **Configure database credentials (optional) and start the Spring Boot backend**:
   By default `backend/src/main/resources/application.yml` connects to `jdbc:postgresql://localhost:5432/finance_uni` with `postgres` / `postgres`. You can override these via environment variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`):
   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```
   *(On Windows PowerShell/CMD, run `.\mvnw.cmd spring-boot:run`. Tables and demo data are created automatically.)*

3. **Install frontend dependencies and start the Vite dev server**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **Open the application**:
   Navigate to `http://localhost:5173` and sign in with one of the demo accounts below.

## Demo Login Credentials

| Username | Password  | Full Name     | Role        | Permissions |
| -------- | --------- | ------------- | ----------- | ----------- |
| `admin`  | `demo123` | Admin Finance | `admin`     | Full access (including Tax Activation/Edit & Write-Off) |
| `demo`   | `demo123` | Dina Pratama  | `collector` | View all 5 screens, log follow-ups, record payments (no Tax Activation/Edit or Write-Off) |
