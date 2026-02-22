# Testing Checklist - Leave Management System

## Unit Tests

### Authentication
- [x] Login with valid credentials
- [x] Login with invalid credentials
- [x] Expired token rejected
- [x] Invalid token rejected
- [x] Password change works
- [x] Role-based access denied for unauthorized users

### Employees
- [ ] Create employee with valid data
- [ ] Create employee with duplicate code (should fail)
- [ ] Update employee information
- [ ] Soft delete employee (status = inactive)
- [ ] New joiner auto-gets 5 EL (not 60) for first 12 months
- [ ] All leave types initialized on employee creation

### Leave Calculation
- [ ] Working days excludes Sundays
- [ ] Working days excludes Gazetted Holidays
- [ ] Correct working days for Friday to Monday (should be 3, not 4)
- [ ] Correct calculation for same-day leave (1 working day)
- [ ] Half-day leave = 0.5 days

### Leave Application
- [ ] Apply leave with sufficient balance
- [ ] Application rejected with insufficient balance
- [ ] Overlapping leave dates prevented
- [ ] Cannot apply with from_date > to_date
- [ ] Balance updated after approval
- [ ] Balance NOT updated after rejection

### Year-End Processing
- [ ] EL carry forward limited to 30 days
- [ ] HPL carry forward limited to 20 days
- [ ] CL reset to 15 (no carry forward)
- [ ] RH reset to 2 (no carry forward)
- [ ] PL/ML/CCL not reset (lifetime entitlement)
- [ ] Cannot process same year twice
- [ ] Previous year archived correctly

### Leave Types
- [ ] EL restricted to All gender
- [ ] ML restricted to Female gender
- [ ] PL restricted to Male gender
- [ ] CCL restricted to Female gender
- [ ] Cannot apply gender-restricted leave as wrong gender

## Integration Tests

### Holiday Scenarios
- [ ] GH (Gazetted Holiday) automatically excluded from leave count
- [ ] RH (Restricted Holiday) employee's choice excluded
- [ ] Employee cannot use leave on GH without override
- [ ] Holiday calendar properly configured

### Approval Workflow
- [ ] Employee applies → status = pending
- [ ] Manager approves → status = approved, balance updated
- [ ] Manager rejects → status = rejected, balance unchanged
- [ ] Cannot cancel approved application (soft delete to cancelled)
- [ ] Approval email sent (if configured)

### New Joiner Scenarios
- [ ] Join on 2025-10-15 → EL = 5 (not 60) for 2025
- [ ] Same employee on 2026-10-15 → EL = 60 for 2026
- [ ] All other leaves initialized at full entitlement from day 1

### Multi-Employee Scenarios
- [ ] Multiple applications on same day handled correctly
- [ ] Overlapping applications for different employees allowed
- [ ] Same employee different leave types allowed simultaneously

## Performance Tests

### Load Testing
- [ ] System handles 2000 employees without slowdown
- [ ] Dashboard loads in < 2 seconds with 2000 employees
- [ ] Report generation < 5 seconds for 2000 employees
- [ ] Bulk approval of 100+ applications completes in < 10 seconds

### Database
- [ ] All queries use appropriate indexes
- [ ] No N+1 query problems
- [ ] Connection pooling works
- [ ] 10,000 leave applications queries complete in < 1 second

## Data Validation Tests

### Input Validation
- [ ] Empty username rejected
- [ ] Empty password rejected
- [ ] Invalid email format rejected
- [ ] Future date of joining accepted (not yet joined)
- [ ] Same employee code not allowed twice
- [ ] Employee code unique constraint enforced

### Business Rule Validation
- [x] Insufficient balance blocks approval
- [x] Overlapping dates prevented
- [x] Invalid date range blocked
- [x] Working days calculated excluding Sundays
- [x] Working days excluding gazetted holidays
- [x] Gender-based leaves validated

## Security Tests

### Authentication Security
- [ ] Passwords hashed with bcrypt (not plaintext)
- [ ] JWT token properly signed
- [ ] Tokens expire after configured period
- [ ] Refresh token works
- [ ] Logout invalidates session

### Authorization
- [ ] Employee cannot view other employee's leave
- [ ] Employee cannot approve leave
- [ ] Manager cannot access admin functions
- [ ] Admin can access everything

### Data Protection
- [ ] No sensitive data in logs
- [ ] Audit logs immutable after creation
- [ ] Deleted employees cannot login
- [ ] No SQL injection possible (parameterized queries)
- [ ] No XSS possible (escaped output)
- [ ] CORS properly configured

## UI/UX Tests

### Navigation
- [ ] All menu items work
- [ ] Breadcrumbs navigate correctly
- [ ] Back button works
- [ ] Links point to correct pages

### Forms
- [ ] Form validation on client side
- [ ] Form validation on server side
- [ ] Error messages are clear
- [ ] Success messages appear
- [ ] Required fields marked
- [ ] Cancel button clears form

### Responsive Design
- [ ] Mobile (< 480px) layout works
- [ ] Tablet (480-768px) layout works
- [ ] Desktop (> 768px) layout works
- [ ] Tables scroll horizontally on mobile
- [ ] Buttons are touch-friendly

### Data Display
- [ ] Tables sortable by columns
- [ ] Pagination works
- [ ] Search filters work
- [ ] Date picker shows calendar
- [ ] Numbers formatted correctly
- [ ] Currency shows rupees

## Compliance Tests

### Audit Requirements
- [ ] All leave applications logged
- [ ] All approvals logged with approver name
- [ ] All rejections logged with reason
- [ ] All updates logged with old/new values
- [ ] User IP address logged
- [ ] Audit logs cannot be deleted

### Data Privacy
- [ ] Employees cannot see other's leave details
- [ ] Managers see only subordinates' leave
- [ ] Admin can see all
- [ ] Personal data protected (PII)
- [ ] No data exported without audit logging

## Scenario Tests

### Scenario 1: Manager Approving Team Leave
```
1. Manager logs in
2. Goes to Leave → Pending
3. Sees 5 pending applications from team
4. Approves 3, rejects 2 with reason
5. Verify 3 balances updated, 2 untouched
```

### Scenario 2: New Employee Joining Mid-Year
```
1. Admin creates employee (DOJ = 2026-06-01)
2. EL initialized to 5 (not 60)
3. Employee applies for EL
4. Verify correct balance tracking
5. At year-end 2026 → 2027, EL = 60
```

### Scenario 3: Gender-Specific Leave
```
1. Male employee tries to apply for ML (Maternity)
2. System rejects (gender mismatch)
3. Female employee applies for PL (Paternity)
4. System rejects (gender mismatch)
5. Female employee applies for ML
6. System accepts
```

### Scenario 4: Year-End Rollover with Carry Forward
```
1. Employee EL balance at year-end 2026 = 45 days
2. Run year-end processing
3. Verify opening balance 2027 = 30 (max carry forward)
4. Verify entitled days 2027 = 60
5. Verify available days 2027 = 90
```

### Scenario 5: Overlapping Leave Prevention
```
1. Employee applies for 2026-03-01 to 2026-03-05
2. Manager approves
3. Same employee tries 2026-03-03 to 2026-03-10
4. System blocks with error (overlaps with existing approved)
```

## Browser Compatibility

- [ ] Chrome (latest 2 versions)
- [ ] Firefox (latest 2 versions)
- [ ] Safari (latest 2 versions)
- [ ] Edge (latest 2 versions)
- [ ] Mobile Safari (iOS 14+)
- [ ] Chrome Mobile (Android 10+)

## Manual Testing Checklist

### Daily Usage Flow
- [ ] Login works
- [ ] Dashboard loads all metrics
- [ ] Can view own leave balance
- [ ] Can apply for leave
- [ ] Can view leave applications
- [ ] Can logout

### Admin Flow
- [ ] Can add new employee
- [ ] Can view all employees
- [ ] Can approve leave
- [ ] Can generate reports
- [ ] Can access settings
- [ ] Can run year-end

### Manager Flow
- [ ] Can view team members
- [ ] Can see pending applications
- [ ] Can approve team leave
- [ ] Can view department reports
- [ ] Cannot access admin functions
- [ ] Cannot modify employees

## Test Data Requirements

√ 8-10 employees with varied joining dates
√ 2 new joiners (< 12 months)
√ Mix of male and female employees
√ Different departments (Engineering, HR, Finance, Operations)
√ 3-5 managers with team structure
√ 7 leave types configured
√ 15-20 sample leave applications
- 5 pending, 7 approved, 3 rejected, 2 cancelled
√ 10-12 gazetted holidays
√ 20+ restricted holiday options

## Report Verification

- [ ] Leave Balance Report shows correct balances
- [ ] Utilization Report shows percentage calculation
- [ ] Department Report aggregates correctly
- [ ] Year-End Summary shows carry-forward eligible
- [ ] PDF export readable
- [ ] Excel export opens in Excel

## Edge Cases

- [ ] Half-day leave (0.5 days)
- [ ] Single day leave
- [ ] Leave spanning weekend
- [ ] Leave during holidays
- [ ] Leave across month boundary
- [ ] Leave across year boundary (rare in production)
- [ ] Employee with zero leave balance
- [ ] Employee with negative balance (advanced leave)
- [ ] Maximum supported balance (9999 days)
- [ ] Multiple rapid approvals (concurrency)

## Accessibility Tests

- [ ] Forms keyboard navigable
- [ ] Screen reader compatible
- [ ] Color not only indicator
- [ ] Sufficient contrast ratio
- [ ] Focus indicator visible
- [ ] Error messages linked to fields

---

## Sign-Off

- [ ] All tests passed
- [ ] No critical bugs
- [ ] Performance acceptable
- [ ] Security validated
- [ ] Ready for production

**Tested By**: _______________
**Date**: _____/_____/______
**Version**: 1.0.0
