# Production Hours Tracker

Production-hours tracking web app for an internal manufacturing company. This v1 is designed around one core outcome: by end of day, management can open a Sales Order and see total labor hours against that Sales Order.

## V1 Approach

- React frontend with a mobile-first employee workflow
- Node.js + Express REST API backend
- PostgreSQL database
- Google Workspace authentication only
- Role-based access control for `admin`, `supervisor`, and `employee`
- Manual admin-managed Sales Orders and Production Numbers for v1
- SAP-friendly design later by keeping Sales Orders and Production Numbers as first-class records with external ID fields available for future sync work

## Project Structure

```text
.
|-- backend
|   |-- sql
|   |-- src
|   |   |-- config
|   |   |-- db
|   |   |-- lib
|   |   |-- middleware
|   |   |-- modules
|   |   `-- routes
|   `-- scripts
`-- frontend
    |-- src
    |   |-- api
    |   |-- components
    |   |-- layouts
    |   |-- pages
    |   |-- styles
    |   `-- utils
    `-- public
```

## UX Priorities

- Employee flow optimized for under 15 seconds on a phone
- Department QR code sets department context up front
- Large tap targets
- Very little typing
- Clear separation between employee and admin/supervisor features

## Core Data Model

### `users`
- `id`
- `email`
- `full_name`
- `role`
- `department_id`
- `is_active`
- `created_at`
- `updated_at`
- `created_by`

### `departments`
- `id`
- `code`
- `name`
- `production_number_mode` (`required`, `optional`, `hidden`)
- `is_active`

### `sales_orders`
- `id`
- `sales_order_number`
- `customer_name`
- `job_name`
- `status` (`draft`, `active`, `inactive`, `completed`, `archived`)
- `estimated_hours`
- `is_active`
- `created_at`
- `updated_at`
- `created_by`

### `production_numbers`
- `id`
- `sales_order_id`
- `production_number`
- `description`
- `status`
- `is_active`
- `created_at`
- `updated_at`
- `created_by`

### `production_number_departments`
- `id`
- `production_number_id`
- `department_id`
- `created_at`
- `created_by`

### `time_entries`
- `id`
- `user_id`
- `department_id`
- `sales_order_id`
- `production_number_id`
- `entry_method` (`timer`, `manual`)
- `started_at`
- `ended_at`
- `minutes`
- `entry_date`
- `notes`
- `status` (`running`, `saved`, `submitted`, `corrected`)
- `is_corrected`
- `corrected_by`
- `created_at`
- `updated_at`
- `created_by`

### `daily_submissions`
- `id`
- `user_id`
- `department_id`
- `submission_date`
- `status` (`submitted`, `reopened`)
- `submitted_at`
- `created_at`
- `updated_at`

## API Design

### Auth
- `GET /api/health`
- `GET /api/auth/me`
- `GET /api/auth/google`
- `GET /api/auth/google/callback`
- `POST /api/auth/logout`

### Employee
- `GET /api/departments`
- `GET /api/employee/active-sales-orders?departmentId=`
- `GET /api/employee/production-numbers?salesOrderId=&departmentId=`
- `POST /api/time-entries/timer/start`
- `POST /api/time-entries/timer/stop`
- `POST /api/time-entries/manual`
- `GET /api/time-entries/mine?date=`
- `POST /api/daily-submissions`

### Supervisor
- `GET /api/supervisor/dashboard?date=`
- `GET /api/supervisor/missing-hours?date=&departmentId=`
- `PATCH /api/time-entries/:id`
- `GET /api/reports/sales-orders/:salesOrderId`

### Admin
- `GET /api/admin/sales-orders`
- `POST /api/admin/sales-orders`
- `PATCH /api/admin/sales-orders/:id`
- `GET /api/admin/production-numbers`
- `POST /api/admin/production-numbers`
- `PATCH /api/admin/production-numbers/:id`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id`

## Page Structure

- `/login`
- `/app`
- `/app/department/:departmentCode`
- `/app/sales-orders`
- `/app/production-numbers`
- `/app/timer`
- `/app/manual-entry`
- `/app/review`
- `/admin`
- `/admin/sales-orders`
- `/admin/production-numbers`
- `/supervisor`
- `/reports`
- `/reports/sales-orders/:salesOrderId`

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the examples and set real values:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 3. Create the database

Create a PostgreSQL database, then run:

```bash
psql -d your_database_name -f backend/sql/schema.sql
npm run seed
```

### 4. Start the app

```bash
npm run dev:backend
npm run dev:frontend
```

Frontend defaults to `http://localhost:5173` and backend defaults to `http://localhost:4000`.

## Demo Accounts

The seed script creates demo users with company-style emails:

- `admin@company.com`
- `supervisor@company.com`
- `fab1@company.com`
- `weld1@company.com`
- `electrical1@company.com`

In production, access should be restricted to your real Google Workspace domain in the backend auth config.

## First-Time Google Login

Company Google Workspace users are auto-provisioned on first login.

- The app creates the user automatically from their Google email and display name
- New Google users default to the `employee` role
- Admins can later promote them to `supervisor` or `admin`
- Inactive users are still blocked from signing in

## Future SAP Extension

The code is intentionally structured so SAP sync can be added later without rewriting the employee workflow:

- Sales Orders stay admin-created in v1
- Production Numbers remain linked to Sales Orders directly
- Future external IDs can be added on Sales Orders and Production Numbers
- Sync jobs can later upsert those records while preserving local time-entry history
