# User Manual - Leave Management System

## Table of Contents
1. [Getting Started](#getting-started)
2. [Dashboard](#dashboard)
3. [Managing Your Leave](#managing-your-leave)
4. [Leave Types](#leave-types)
5. [FAQ](#faq)

## Getting Started

### Login

1. Open http://localhost:3000
2. Enter your credentials (provided by HR)
3. Click "Sign In"

**Note**: First-time login may ask you to set a password.

### Changing Your Password

1. Click on your username in top-right corner
2. Select "Change Password"
3. Enter current and new password
4. Click "Update"

## Dashboard

The Dashboard shows your leave summary:

- **Quick Stats**: Total employees, pending approvals, people on leave today
- **On Leave Today**: Who's absent today
- **Recent Applications**: Latest leave requests
- **Charts**: Visual breakdown by leave type and department

### Filters

- Search by employee name or code
- Filter by department
- Filter by date range

## Managing Your Leave

### Apply for Leave

1. Go to **Leave** menu
2. Click "Apply Leave"
3. Fill in the form:
   - **Employee**: Select yourself (employees) or target employee (managers/admin)
   - **Leave Type**: EL, CL, HPL, etc.
   - **From Date**: Start date
   - **To Date**: End date
   - **Reason**: Why you need leave
4. Click "Apply"

**Note**: Your available balance is shown before submission. Insufficient balance will be rejected.

### Check Your Balance

1. Go to **Leave** → **My Balance**
2. View your balances for all leave types
3. Green: Good balance, Red: Low balance

### View Your Leave History

1. Go to **Leave** → **My Applications**
2. See all your submitted requests
3. Status shows: Pending, Approved, Rejected, Cancelled

### Approve Leave (Managers)

1. Go to **Leave** → **Pending Requests**
2. Review each application
3. Click "Approve" or "Reject"
4. Add optional reason
5. Confirm

**Important**: Approval deducts from employee's balance immediately.

## Leave Types

### Earned Leave (EL)
- **Annual**: 60 days
- **New Joiners**: 5 days for first 12 months
- **Carry Forward**: Max 30 days to next year
- **Use**: General purpose leave

### Casual Leave (CL)
- **Annual**: 15 days
- **Carry Forward**: Not carried forward (reset yearly)
- **Use**: Unexpected absences, personal matters

### Half Pay Leave (HPL)
- **Annual**: 20 days
- **Carry Forward**: Max 20 days
- **Use**: Personal/family matters with half salary

### Restricted Holiday (RH)
- **Annual**: 2 days to choose from 20-30 options
- **Carry Forward**: Not carried forward
- **Use**: Choose your own holidays

### Special Leaves (Gender-Specific)
- **Paternity Leave (PL)**: 15 days per child (Male)
- **Maternity Leave (ML)**: 180 days lifetime (Female)
- **Child Care Leave (CCL)**: 2 years lifetime (Female)

## FAQ

### Can I cancel an applied leave?
Yes, you can cancel pending applications. Go to your applications and click "Cancel". Once approved, you cannot cancel directly - contact HR.

### What if I don't have enough balance?
The system shows a warning. Negative balance may be advanced with manager approval.

### Are weekends counted?
No, Sundays are automatically excluded. Gazetted holidays are also not counted.

### Who can approve my leave?
Your direct manager, or any HR admin.

### How are half-days recorded?
Half-day leave = 0.5 days counted. Select dates accordingly.

### What happens at year-end?
- All balances are carried forward (up to limits)
- CL and RH reset to full values
- You can't apply leave during year-end processing
- Check "Reports" for carry-forward details

### Can I apply leave retroactively?
Depends on company policy. Contact HR.

### Who sees my leave?
- Your manager (can approve)
- HR/Admin (full access)
- Other employees (can't see your details)

---

For more help, contact HR: hr@company.com
