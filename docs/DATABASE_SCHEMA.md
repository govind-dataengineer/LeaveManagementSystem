# Leave Management System - Database Schema

## Overview
The database uses SQLite for easy deployment and portability. All entities support audit trailing and timestamping.

## Tables

### system_settings
Stores global application configuration.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | TEXT | PRIMARY KEY | Unique identifier |
| current_year | INTEGER | DEFAULT 2026 | Active fiscal year |
| company_name | TEXT | | Company name for display |
| company_logo | TEXT | | URL to logo |
| max_el_carry_forward | INTEGER | DEFAULT 30 | Max EL days to carry forward |
| max_hpl_carry_forward | INTEGER | DEFAULT 20 | Max HPL days to carry forward |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last modification |

### users
Authentication and role management for system users.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | TEXT | PRIMARY KEY | Unique identifier |
| username | TEXT | UNIQUE NOT NULL | Login username |
| password | TEXT | NOT NULL | Hashed password (bcrypt) |
| email | TEXT | | Email address |
| role | TEXT | CHECK(admin\|manager\|employee) | User role |
| employee_id | TEXT | FK employees(id) | Associated employee |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last modification |

### employees
Master employee data.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | TEXT | PRIMARY KEY | Unique identifier |
| employee_code | TEXT | UNIQUE NOT NULL | Official employee code |
| name | TEXT | NOT NULL | Full name |
| email | TEXT | | Personal email |
| phone | TEXT | | Contact number |
| gender | TEXT | CHECK(Male\|Female\|Other) | Gender |
| date_of_joining | DATE | NOT NULL | DOJ (for leave calculation) |
| rank | TEXT | | Job rank/level |
| department | TEXT | | Department |
| manager_id | TEXT | FK employees(id) | Reporting manager |
| status | TEXT | DEFAULT active | active\|inactive\|resigned |
| address | TEXT | | Street address |
| city | TEXT | | City |
| state | TEXT | | State/Province |
| country | TEXT | | Country |
| postal_code | TEXT | | Postal code |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last modification |

**Indexes**: 
- dept, status (for filtering)

### leave_types
Configurable leave type definitions.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | TEXT | PRIMARY KEY | Unique identifier |
| code | TEXT | UNIQUE NOT NULL | Short code (EL, CL, etc.) |
| name | TEXT | NOT NULL | Full name |
| annual_entitlement | INTEGER | NOT NULL | Days per year |
| carry_forward_limit | INTEGER | DEFAULT 0 | Max days to carry |
| gender_restriction | TEXT | CHECK(All\|Male\|Female) | Gender eligibility |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last modification |

**Sample Data**:
- EL (Earned Leave) - 60 days, 30 carry forward, All
- CL (Casual Leave) - 15 days, 0 carry forward, All
- HPL (Half Pay Leave) - 20 days, 20 carry forward, All
- ML (Maternity Leave) - 180 days, 0 carry forward, Female
- PL (Paternity Leave) - 15 days, 0 carry forward, Male
- CCL (Child Care Leave) - 730 days, 730 carry forward, Female
- RH (Restricted Holiday) - 2 days, 0 carry forward, All

### leave_balances
Current year leave balance for each employee.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | TEXT | PRIMARY KEY | Unique identifier |
| employee_id | TEXT | FK employees(id) NOT NULL | Employee reference |
| leave_type_id | TEXT | FK leave_types(id) NOT NULL | Leave type reference |
| year | INTEGER | NOT NULL | Fiscal year |
| opening_balance | DECIMAL(10,2) | DEFAULT 0 | Carry forward from previous year |
| entitled_days | INTEGER | DEFAULT 0 | Annual entitlement |
| taken_days | DECIMAL(10,2) | DEFAULT 0 | Days already used |
| available_days | DECIMAL(10,2) | | Calculated: opening + entitled - taken |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last modification |

**Unique Constraint**: (employee_id, leave_type_id, year)
**Indexes**: employee_id, year (for queries)

**Formula**: available_days = opening_balance + entitled_days - taken_days

### leave_applications
All leave requests submitted by employees.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | TEXT | PRIMARY KEY | Unique identifier |
| employee_id | TEXT | FK employees(id) NOT NULL | Requesting employee |
| leave_type_id | TEXT | FK leave_types(id) NOT NULL | Type of leave |
| from_date | DATE | NOT NULL | Leave start date |
| to_date | DATE | NOT NULL | Leave end date |
| reason | TEXT | | Leave reason |
| status | TEXT | DEFAULT pending | pending\|approved\|rejected\|cancelled |
| working_days_count | DECIMAL(10,2) | | Auto-calculated (excludes Sundays & GH) |
| approver_id | TEXT | FK employees(id) | Manager who approved |
| approval_date | TIMESTAMP | | When it was approved/rejected |
| approval_reason | TEXT | | Reason for approval/rejection |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Application date |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last modification |

**Indexes**: employee_id, status, from_date, to_date (for queries)

**Business Rules**:
- from_date <= to_date (validated at app layer)
- No overlapping approved applications for same employee
- working_days_count calculated by excluding:
  - Sundays (day_of_week = 0)
  - Gazetted Holidays (holiday_type = 'GH')
- Minimum of 1 working day for a valid application

### holidays
Calendar of gazetted and restricted holidays.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | TEXT | PRIMARY KEY | Unique identifier |
| holiday_date | DATE | NOT NULL | Holiday date |
| holiday_name | TEXT | NOT NULL | Holiday name |
| holiday_type | TEXT | CHECK(GH\|RH) | GH=Gazetted, RH=Restricted |
| year | INTEGER | NOT NULL | Which year |
| description | TEXT | | Additional details |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last modification |

**Unique Constraint**: (holiday_date, year)

**Note**: 
- GH (Gazetted Holidays): Mandatory, apply to all employees
- RH (Restricted Holidays): Employees choose from 20-30 options, typically 2 days

### restricted_holiday_selections
Employee's choice of restricted holidays.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | TEXT | PRIMARY KEY | Unique identifier |
| employee_id | TEXT | FK employees(id) NOT NULL | Employee |
| holiday_id | TEXT | FK holidays(id) NOT NULL | Selected holiday |
| year | INTEGER | NOT NULL | Fiscal year |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Selection date |

**Unique Constraint**: (employee_id, holiday_id)

### leave_balance_archive
Historical year-end snapshots of leave balances.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | TEXT | PRIMARY KEY | Unique identifier |
| employee_id | TEXT | FK employees(id) NOT NULL | Employee |
| leave_type_id | TEXT | FK leave_types(id) NOT NULL | Leave type |
| year | INTEGER | NOT NULL | Which year this was |
| opening_balance | DECIMAL(10,2) | | Balance at year start |
| entitled_days | INTEGER | | Entitlement for year |
| taken_days | DECIMAL(10,2) | | Days taken |
| available_days | DECIMAL(10,2) | | Remaining balance |
| carry_forward_days | DECIMAL(10,2) | | Eligible to carry to next year |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Archive date |

### audit_logs
Immutable log of all system changes for compliance.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | TEXT | PRIMARY KEY | Unique identifier |
| user_id | TEXT | FK users(id) | User making change |
| action | TEXT | NOT NULL | Create\|Update\|Delete\|Approve |
| entity_type | TEXT | | Employee\|LeaveApplication etc. |
| entity_id | TEXT | | ID of modified entity |
| old_values | TEXT | JSON | Previous values |
| new_values | TEXT | JSON | Updated values |
| ip_address | TEXT | | Request IP address |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Change time |

**Indexes**: user_id, entity_type, entity_id (for queries)

### year_end_history
Records of year-end processing events.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | TEXT | PRIMARY KEY | Unique identifier |
| year | INTEGER | UNIQUE NOT NULL | Which year was processed |
| processed_date | TIMESTAMP | | When it was processed |
| processed_by | TEXT | FK users(id) | Admin who processed |
| status | TEXT | | completed\|failed |
| summary | TEXT | | Record count details |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Record created |

## Key Design Decisions

1. **UUIDs for IDs**: All primary keys are UUIDs (TEXT) for distributed system support later
2. **Soft Deletes**: Employees use status='inactive' rather than hard deletion
3. **Immutable Audits**: audit_logs table is never updated after creation
4. **Balance Calculations**: Available days calculated on-the-fly to avoid sync issues
5. **Working Days Exclusion**: Automatically calculated to exclude Sundays and GH
6. **Role-Based Access**: All views respect user roles (admin, manager, employee)
7. **Year-End Archiving**: Archives created before new year balances

## Migrations/Scripts Priority

1. Create all tables (init.js)
2. Insert leave type definitions (seed.js)
3. Insert sample employees and users (seed.js)
4. Initialize leave balances for each employee (seed.js)
5. Create sample holidays (seed.js)
6. Create sample leave applications (seed.js)
