# Admin Manual - Leave Management System

## Table of Contents
1. [Administration Dashboard](#administration-dashboard)
2. [Employee Management](#employee-management)
3. [Leave Type Configuration](#leave-type-configuration)
4. [Holiday Management](#holiday-management)
5. [Year-End Processing](#year-end-processing)
6. [Reports & Analytics](#reports--analytics)
7. [System Settings](#system-settings)
8. [Troubleshooting](#troubleshooting)

## Administration Dashboard

### Access
- Username: `admin`
- Password: `admin123` (change after first login!)

Go to **Settings** → **Access Control** to manage other admins

### Admin Panel Features
- Employee CRUD operations
- Leave approval workflow
- System configuration
- Report generation
- Year-end processing
- Audit logs
- Backup/Restore

## Employee Management

### Adding Employees

1. Go to **Employees** → **Add Employee**
2. Fill in required fields:
   - **Employee Code**: Unique ID (format: EMP001)
   - **Name**: Full name
   - **Email**: Corporate email
   - **Gender**: For gender-specific leaves
   - **Date of Joining**: Determines EL calculation
   - **Rank**: Position level
   - **Department**: For reporting
   - **Manager**: Reporting manager
3. Click "Add"
4. System automatically initializes leave balances

### Bulk Import

1. Go to **Employees** → **Import**
2. Upload CSV file with format:
```
employee_code,name,email,gender,date_of_joining,rank,department
EMP001,Name1,email1@company.com,Male,2020-01-15,Manager,Engineering
EMP002,Name2,email2@company.com,Female,2021-06-10,Engineer,Engineering
```
3. System validates and imports
4. Review imported/failed count

### Editing Employees

1. Go to **Employees** → Search employee
2. Click "Edit"
3. Update fields (code cannot be changed)
4. Save

### Deactivating Employees

1. Go to **Employees** → Select employee
2. Click "Deactivate" (does NOT delete data)
3. Cannot apply new leave once deactivated
4. Can be reactivated anytime

### Viewing Employee Leave Balance

1. Go to **Employees** → Select employee
2. Click "View Balance"
3. Detailed breakdown of all leave types:
   - Opening balance (carried forward)
   - Entitled
   - Taken
   - Available

## Leave Type Configuration

### Default Leave Types

System comes with 7 pre-configured leave types:

| Type | Code | Entitlement | Carry Forward | Gender |
|------|------|-------------|---------------|--------|
| Earned Leave | EL | 60 | 30 | All |
| Casual Leave | CL | 15 | 0 | All |
| Half Pay | HPL | 20 | 20 | All |
| Restricted Holiday | RH | 2 | 0 | All |
| Paternity Leave | PL | 15 | 0 | Male |
| Maternity Leave | ML | 180 | 0 | Female |
| Child Care Leave | CCL | 730 | 730 | Female |

### Modifying Leave Types

1. Go to **Settings** → **Leave Types**
2. Click "Edit" on any leave type
3. Modify:
   - Annual entitlement
   - Carry forward limit
4. Save (affects new year only)

**Note**: Prior years' data is archived and not affected.

## Holiday Management

### Adding Gazetted Holidays (GH)

1. Go to **Holidays** → **Gazetted**
2. Click "Add Holiday"
3. Enter:
   - **Date**: Holiday date
   - **Name**: Holiday name
   - **Year**: Which year
4. Save
5. Automatically excluded from leave calculations

### Managing Restricted Holidays (RH)

1. Go to **Holidays** → **Restricted**
2. View list of 20-30 available options
3. Add new options if needed (e.g., religious festivals)
4. Employees select 2 days from this list

### Import Holidays from Calendar

1. Go to **Holidays** → **Import**
2. Select year and file
3. Choose date range
4. Select holidays to import
5. Review and confirm

## Leave Application Review

### Pending Approvals

1. Go to **Leave** → **Pending**
2. See all unapproved applications
3. Click application to view details:
   - Employee name
   - Leave type and dates
   - Working days count
   - Reason
   - Current balance
4. Click "Approve" or "Reject"
5. Add optional reason (visible to employee)

### Bulk Actions

1. Go to **Leave** → **Pending**
2. Select multiple applications (checkbox)
3. Click "Bulk Approve" or "Bulk Reject"
4. Add reason that applies to all
5. Confirm

**Impact of Approval**:
- Balance is updated immediately
- Employee is notified
- Record is time-stamped
- Logged in audit trail

## Year-End Processing

### What Happens During Year-End

1. Current year balances are archived
2. Carry-forward limits are applied:
   - EL: Max 30 days carried forward
   - HPL: Max 20 days carried forward
   - Others: Fixed entitlements only
3. New year balances are initialized
4. CL and RH reset to zero (will be reset to full in new year)
5. Special leaves (PL, ML, CCL) not reset

### Execute Year-End

1. Go to **Year-End** → **Process**
2. Click "Preview" to see what will happen:
   - Shows carry-forward amounts for each employee
   - Shows new entitlements
3. Click "Process" to execute (IRREVERSIBLE!)
4. System completes in seconds
5. All employees can now apply for new year leave

**Important**: Back up database before running!

### Year-End History

1. Go to **Year-End** → **History**
2. View all past year-end processings
3. See who processed and when
4. Download archive data if needed

## Reports & Analytics

### Leave Balance Report

1. Go to **Reports** → **Leave Balance**
2. Filter by:
   - Department
   - Rank
   - Status
3. View table with all employees' balances
4. Export to PDF or Excel (recommended quarterly)

### Leave Utilization Report

1. Go to **Reports** → **Utilization**
2. Shows for each employee:
   - Leave taken
   - Percentage of entitlement used
   - Identifies overusers/underusers
3. Useful for workload planning

### Department-wise Report

1. Go to **Reports** → **Department**
2. Aggregated by department:
   - Total employees
   - Total balance
   - Utilization percentage
3. Identify department trends
4. Plan departmental activities

### Year-End Summary

1. Go to **Reports** → **Year-End**
2. Shows employees with eligible carry-forward
3. Helps validate  year-end processing
4. Useful for verification

### Export Reports

1. After generating any report
2. Click "Export PDF" or "Export Excel"
3. Use Excel for further analysis
4. Share with stakeholders

## System Settings

### General Settings

1. Go to **Settings** → **General**
2. Configure:
   - **Company Name**: For display
   - **Company Logo**: Your company logo
   - **Active Year**: Current fiscal year
3. Save

### Leave Configuration

1. Go to **Settings** → **Leave Configuration**
2. Adjust:
   - **Max EL Carry Forward**: Default 30
   - **Max HPL Carry Forward**: Default 20
3. Effective for next year

### Email Notifications

1. Go to **Settings** → **Notifications**
2. Configure which events trigger emails:
   - New application submitted
   - Application approved
   - Application rejected
   - Balance warning (< 5 days)
3. Configure email template

### Access Control

1. Go to **Settings** → **Users**
2. Create additional admins:
   - Username (unique)
   - Email
   - Role (admin, manager)
3. Temporary password is generated
4. User must change on first login

## Security & Audit

### Audit Logs

1. Go to **Settings** → **Audit Logs**
2. View all system changes:
   - Who made the change
   - What was changed
   - When it was changed
   - IP address
3. Filter by:
   - User
   - Action type
   - Date range
   - Entity type

### Backup Database

1. Go to **Settings** → **Backup**
2. Click "Create Backup"
3. System generates timestamped backup file
4. Download and store securely
5. Recommend weekly backups

### Restore Database

1. Go to **Settings** → **Restore**
2. Select backup file
3. Confirm (DESTRUCTIVE - will replace current data!)
4. System restores to that point in time

## Troubleshooting

### Employee's Balance Shows Negative

This can be legitimate (negative balance = advance leave).
- Check if approved applications exceed balance
- Verify if advance was authorized
- Add opening balance if needed

### Leave Application Not Appearing

1. Check if from_date <= to_date
2. Verify leave type is applicable for gender
3. Check for overlapping approved applications
4. View audit logs for error details

### Year-End Cannot Be Processed

1. Check if it's already been processed for that year
2. Ensure all employees have balances initialized
3. Backup database and try again
4. Check error logs in backend

### Emails Not Sending

1. Check email configuration in Settings
2. Verify SMTP credentials
3. Check internet connection on server
4. Review backend logs: `backend/logs/email.log`

### Database Growing Large

1. Archive old data from **Settings** → **Maintenance**
2. Run cleanup of deleted records
3. Optimize database
4. Consider regular backups with cleanup

### Performance Slow with 2000+ Employees

1. Check if database is indexed (should be automatic)
2. Use filters (department, status) to reduce query size
3. Paginate reports (don't load all at once)
4. Consider upgrading to PostgreSQL

---

## Best Practices

✓ **Daily**: Review pending leave applications  
✓ **Weekly**: Backup database  
✓ **Monthly**: Review audit logs  
✓ **Quarterly**: Generate utilization reports  
✓ **Yearly**: Plan year-end processing with IT  
✓ **Always**: Communicate dates & deadlines to employees

---

For urgent issues: IT Support: it-support@company.com
