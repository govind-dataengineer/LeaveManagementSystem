# AI Agent Instructions - Leave Management System

## Quick Project Summary

**Leave Management System**: A production-ready web application for managing employee leave/absences for 2000+ staff. Built with Node.js/Express backend and React frontend. Handles 7 distinct leave types with complex business rules (carry-forward limits, gender-based restrictions, working day calculations, year-end rollover).

## Architecture Overview

### Project Structure
```
backend/          - Node.js/Express REST API (port 5000)
frontend/         - React SPA (port 3000, serves on 3000)
database/         - SQLite with seeds and initialization
docs/             - Complete documentation
scripts/          - Setup automation (setup.sh, setup.bat)
```

### Tech Stack
- **Backend**: Node.js 16+, Express.js 4.x, SQLite3 (can upgrade to PostgreSQL)
- **Frontend**: React 18, Chart.js for analytics
- **Auth**: JWT + bcrypt
- **Database**: SQLite (local), can scale to PostgreSQL

## Critical Business Rules

### Leave Types (7 Total)
1. **EL (Earned Leave)**: 60 days/year, max 30 carry-forward. New joiners get 5 days first year.
2. **CL (Casual Leave)**: 15 days/year, 0 carry-forward (use-it-or-lose-it)
3. **HPL (Half Pay Leave)**: 20 days/year, max 20 carry-forward
4. **RH (Restricted Holiday)**: 2 days/year from 20-30 options
5. **PL (Paternity Leave)**: 15 days per child (Male only)
6. **ML (Maternity Leave)**: 180 days lifetime (Female only)
7. **CCL (Child Care Leave)**: 730 days lifetime, Female only

### Critical Calculations
- **Working Days**: Exclude all Sundays + Gazetted Holidays
- **New Joiner Rule**: If joining < 12 months ago, EL = 5 (not 60)
- **Balance**: REAL-TIME calculated = Opening + Entitled - Taken
- **Approval Impact**: Upon approval, balance deducted immediately
- **Year-End**: Carry-forward applied, CL/RH reset, archive created

### Business Constraints
- Overlapping leave applications prevented (no double-booking)
- Cannot apply with insufficient balance (blocks unless manager override)
- Gender restrictions enforced (PL/ML/CCL gender-specific)
- Half-day support (0.5 days per instance)

## Key Files & Their Purposes

### Backend
- `server.js` - Express app entry point, route setup, middleware
- `database/db.js` - SQLite connection and query helpers
- `database/init.js` - Schema creation (11 tables with indexes)
- `database/seed.js` - Sample data (10 employees, 15 leaves, holidays)
- `middleware/auth.js` - JWT token verification + role checks
- `routes/auth.js` - Login/logout/verify endpoints
- `routes/employees.js` - CRUD for employees + bulk import
- `routes/leaves.js` - Apply/approve/reject leave + balance queries
- `routes/holidays.js` - Holiday calendar management
- `routes/dashboard.js` - Stats, on-leave-today, chart data
- `routes/reports.js` - All report endpoints + export
- `routes/yearEnd.js` - Year-end preview/process
- `routes/settings.js` - System config + leave type management

### Frontend
- `src/App.js` - Main router + nav, auth state management
- `src/pages/Login.js` - Authentication page
- `src/pages/Dashboard.js` - Overview & analytics (Charts)
- `src/pages/Employees.js` - Employee list + add/edit modal
- `src/pages/LeaveApplications.js` - Apply/approve/manage leave
- `src/pages/Reports.js` - Report generation + export
- `src/pages/YearEnd.js` - Year-end preview + processing
- `src/services/api.js` - Axios client + all API calls
- `src/styles/*.css` - Component styles (responsive)

### Database Schema (Key Tables)
- `users` - Auth + role (admin/manager/employee)
- `employees` - Master data + department hierarchy
- `leave_types` - Configurable definitions (7 pre-added)
- `leave_balances` - Current year balance per employee/type
- `leave_applications` - All leave requests (CRUD + approval)
- `holidays` - GH (mandatory) + RH (choice)
- `restricted_holiday_selections` - Employee's RH choices
- `leave_balance_archive` - Year-end snapshots
- `audit_logs` - Immutable change history
- `year_end_history` - Processing records

## Development Workflows

### Setup
```bash
./scripts/setup.sh        # Mac/Linux (one-command setup)
scripts\setup.bat         # Windows

# Or manual:
cd backend && npm install && npm run init-db && npm run seed-db
cd frontend && npm install
```

### Local Development
```bash
# Terminal 1 - Backend
cd backend && npm run dev   # Runs on :5000, auto-reload

# Terminal 2 - Frontend
cd frontend && npm start    # Runs on :3000, auto-reload

# Test credentials
Admin: admin / admin123
Employee: emp001 / emp123
```

### Database Management
```bash
# Initialize fresh schema
npm run init-db

# Seed sample data
npm run seed-db

# Reset completely (DESTRUCTIVE)
rm database/leave_management.db && npm run init-db && npm run seed-db
```

## Critical Patterns & Conventions

### API Response Format
```json
{
  "data": { },           // Success: return data
  "error": "message",    // Error: return error message
  "timestamp": "ISO"     // All responses timestamped
}
```

### Authentication Flow
1. Frontend POST `/auth/login` with credentials
2. Backend returns JWT token + user object
3. Frontend stores token in localStorage
4. All subsequent requests include `Authorization: Bearer <token>`
5. Backend middleware validates + extracts user context

### Leave Approval Logic
```javascript
// When manager approves:
1. Fetch employee's current balance
2. Check if balance.available_days >= application.working_days_count
3. If sufficient:
   - Update balance: taken_days += working_days, available_days -= working_days
   - Set application status = 'approved'
   - Record approver + approval_date
4. If insufficient: Reject with error message
```

### Year-End Processing
```javascript
// Prerequisite: Users calls GET /year-end/preview first
// Then: POST /year-end/process
1. For each employee-leave_type combination:
   - Archive current balance to leave_balance_archive
   - Calculate carry_forward = MIN(available_days, carry_forward_limit)
   - For CL/RH (no carry): carry_forward = 0
2. Create NEW leave_balances entry for next year:
   - opening_balance = carry_forward_amount
   - entitled_days = leave_type.annual_entitlement
   - taken_days = 0
   - available_days = opening + entitled
3. Record the processing in year_end_history
4. Cannot process same year twice (unique constraint on year)
```

### Date Calculations (Working Days)
```javascript
// Calculate working days between from_date and to_date:
1. Get all holidays WHERE month/year overlap
2. For each day in range:
   - If day_of_week == 0 (Sunday): skip
   - If holiday_date in holiday set: skip
   - Else: count++
3. Return count (minimum 1 for same-day leave)
```

## Common Tasks for AI Agents

### Adding a New Leave Type
1. Database: Add row to `leave_types` table
2. Seeding: Include in seed data
3. Validation: Add to gender/entitlement checks
4. Frontend: Update dropdown in LeaveApplications.js
5. Documentation: Update USER_MANUAL.md

### Fixing a Leave Approval Bug
1. Check `routes/leaves.js` - `PUT /leave/applications/:id`
2. Verify balance calculation at approval time
3. Check for race conditions (concurrent approvals)
4. Verify balance update actually ran (check database)
5. Add test case to TESTING_CHECKLIST.md

### Adding a New Report
1. Create endpoint in `routes/reports.js`
2. Write query joining employees + leave_balances + leave_applications
3. Ensure date filtering works
4. Add frontend page in `src/pages/Reports.js`
5. Export as PDF/Excel via existing export endpoint

### Scaling to PostgreSQL
1. Replace sqlite3 with pg dependency
2. Update `database/db.js` connection
3. Adjust SQL dialect (SQLite → PostgreSQL syntax minimal)
4. Update `.env` to point to Postgres URI
5. Run init/seed scripts again
6. No application code changes needed

## Testing Coverage & Validation

### Must-Pass Test Scenarios
✅ New joiner (DOJ < 12 months) gets 5 EL, not 60
✅ Working days calculation: Friday→Monday = 3 days (exclude Sunday)
✅ Leave approval updates balance immediately
✅ Overlapping approved leaves for same employee blocked
✅ Insufficient balance blocks approval
✅ Carry-forward respects max (30 for EL, 20 for HPL)
✅ Gender-specific leaves validated (PL male, ML female, CCL female)
✅ Year-end rollover creates correct opening balance

See `docs/TESTING_CHECKLIST.md` for 100+ test cases.

## Security Considerations

✅ **Passwords**: Hashed with bcrypt (10 salt rounds)
✅ **Auth**: JWT tokens with expiry (default 7d)
✅ **CSRF**: Routes expect JWT in header (not cookie)
✅ **SQL Injection**: All queries parameterized
✅ **XSS**: React auto-escapes, no dangerouslySetInnerHTML
✅ **CORS**: Configured via CORS_ORIGIN env var
✅ **Audit Logs**: Immutable, never deleted
✅ **Role Checks**: Middleware validates on every protected endpoint

### Production Secrets
- Generate random JWT_SECRET (32+ chars)
- Use strong database password
- Enable HTTPS (Nginx SSL termination)
- Set secure CORS_ORIGIN
- Rotate JWT keys periodically
- Monitor audit logs for anomalies

## Performance Targets

- ✅ Dashboard load: < 2 seconds (2000 employees)
- ✅ API response: < 200ms average
- ✅ Report generation: < 5 seconds
- ✅ Database query: < 100ms
- ✅ Year-end processing: < 2 minutes (all employees)

Indexes enable fast queries on: department, status, dates, user IDs.

## Documentation Map

| Document | Purpose |
|----------|---------|
| `README.md` | Project overview, quick start |
| `docs/API_DOCUMENTATION.md` | 25+ API endpoints with examples |
| `docs/DATABASE_SCHEMA.md` | Table design, relationships, indexes |
| `docs/USER_MANUAL.md` | How employees use the system |
| `docs/ADMIN_MANUAL.md` | How admins operate/configure |
| `docs/TESTING_CHECKLIST.md` | 100+ test scenarios |
| `docs/DEPLOYMENT_GUIDE.md` | Linux/Docker/Production setup |
| `docs/CLIENT_PRESENTATION.md` | Sales pitch + ROI |

## Deployment Checklist

- [ ] Change JWT_SECRET to random value
- [ ] Set NODE_ENV=production
- [ ] Configure CORS_ORIGIN to actual domain
- [ ] Use PostgreSQL (not SQLite) for production
- [ ] Setup automated backups (daily)
- [ ] Enable HTTPS (SSL certificate)
- [ ] Configure rate limiting
- [ ] Setup monitoring/alerting
- [ ] Document rollback procedure
- [ ] Test disaster recovery

See `docs/DEPLOYMENT_GUIDE.md` for step-by-step.

## Common Issues & Fixes

| Issue | Root Cause | Solution |
|-------|-----------|----------|
| Working days wrong | Includes Sundays | Check: `dayOfWeek !== 0` filter |
| Balance not updating on approval | Query didn't run | Check transaction + rollback |
| Year-end already processed | Unique constraint | Preview before processing |
| New joiner gets 60 EL | Missing < 12 month check | Add: `monthsSinceJoining < 12` |
| CORS error on approve | Frontend not sending JWT | Check: localStorage token exists |
| Database locked | Multiple writes concurrent | Use transaction + queue |

## Useful Commands

```bash
# Backend
npm run dev              # Dev server with auto-reload
npm run init-db          # Create schema
npm run seed-db          # Add sample data
npm test                 # Run tests
npm run lint             # Check code style

# Frontend
npm start                # Dev server :3000
npm run build            # Production build
npm test                 # Component tests
npm run eject            # WARNING: Cannot undo

# Database
sqlite3 leave_management.db  "SELECT * FROM employees;"
sqlite3 leave_management.db  "PRAGMA table_info(leave_applications);"
```

## For New AI Agents: Getting Started

1. **Read this file first** (you are here)
2. Read `README.md` - project overview
3. Read `docs/DATABASE_SCHEMA.md` - understand data model
4. Review `docs/API_DOCUMENTATION.md` - understand endpoints
5. Run `./scripts/setup.sh` - get local instance running
6. Login to http://localhost:3000 (admin/admin123)
7. Create test application, verify calculations
8. Read backend code: `backend/routes/leaves.js` - core logic
9. Read frontend code: `frontend/src/pages/LeaveApplications.js` - UI logic
10. Check `docs/TESTING_CHECKLIST.md` for edge cases

## Escalation Path

For difficult problems:
1. Check TESTING_CHECKLIST.md for similar scenario
2. Review `docs/DEPLOYMENT_GUIDE.md` for ops issues
3. Search code for `TODO` or `FIXME` comments
4. Check audit logs for state history
5. Test scenario in isolation (see test data)

---

**Last Updated**: February 18, 2026 v1.0.0
**Status**: Production Ready
**Maintainer**: Development Team
