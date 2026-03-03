const { dbRun, dbGet, dbAll } = require('./db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const seedDatabase = async () => {
  console.log('Seeding database with sample data...');

  try {
    // Create system settings
    const settingId = uuidv4();
    await dbRun(
      `INSERT OR REPLACE INTO system_settings (id, current_year, company_name) 
       VALUES (?, ?, ?)`,
      [settingId, 2026, 'Global Tech Solutions Ltd.']
    );

    // Create leave types
    const leaveTypes = [
      { code: 'EL', name: 'Earned Leave', entitlement: 60, carryForward: 30, gender: 'All' },
      { code: 'CL', name: 'Casual Leave', entitlement: 15, carryForward: 0, gender: 'All' },
      { code: 'HPL', name: 'Half Pay Leave', entitlement: 20, carryForward: 20, gender: 'All' },
      { code: 'RH', name: 'Restricted Holiday', entitlement: 2, carryForward: 0, gender: 'All' },
      { code: 'PL', name: 'Paternity Leave', entitlement: 15, carryForward: 0, gender: 'Male' },
      { code: 'ML', name: 'Maternity Leave', entitlement: 180, carryForward: 0, gender: 'Female' },
      { code: 'CCL', name: 'Child Care Leave', entitlement: 730, carryForward: 730, gender: 'Female' }
    ];

    const leaveTypeIds = {};
    for (const lt of leaveTypes) {
      const id = uuidv4();
      leaveTypeIds[lt.code] = id;
      await dbRun(
        `INSERT OR IGNORE INTO leave_types (id, code, name, annual_entitlement, carry_forward_limit, gender_restriction)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, lt.code, lt.name, lt.entitlement, lt.carryForward, lt.gender]
      );
    }

    // Create employees
    // Note: Manager references must be created in order (managers before subordinates)
    const employees = [
      {
        code: 'EMP001',
        name: 'Rajesh Kumar',
        email: 'rajesh@company.com',
        phone: '98765-43210',
        gender: 'Male',
        doj: '2020-01-15',
        rank: 'Manager',
        department: 'Engineering',
        manager: null
      },
      {
        code: 'EMP004',
        name: 'Neha Singh',
        email: 'neha@company.com',
        phone: '98765-43213',
        gender: 'Female',
        doj: '2019-03-20',
        rank: 'HR Manager',
        department: 'Human Resources',
        manager: null
      },
      {
        code: 'EMP006',
        name: 'Divya Nair',
        email: 'divya@company.com',
        phone: '98765-43215',
        gender: 'Female',
        doj: '2018-07-15',
        rank: 'Finance Head',
        department: 'Finance',
        manager: null
      },
      {
        code: 'EMP007',
        name: 'Sanjay Reddy',
        email: 'sanjay@company.com',
        phone: '98765-43216',
        gender: 'Male',
        doj: '2023-02-01',
        rank: 'Operations Manager',
        department: 'Operations',
        manager: null
      },
      {
        code: 'EMP010',
        name: 'Sakshi Joshi',
        email: 'sakshi@company.com',
        phone: '98765-43219',
        gender: 'Female',
        doj: '2020-11-01',
        rank: 'Senior Manager',
        department: 'Engineering',
        manager: null
      },
      {
        code: 'EMP002',
        name: 'Priya Sharma',
        email: 'priya@company.com',
        phone: '98765-43211',
        gender: 'Female',
        doj: '2021-06-10',
        rank: 'Senior Engineer',
        department: 'Engineering',
        manager: 'EMP001'
      },
      {
        code: 'EMP005',
        name: 'Vikram Verma',
        email: 'vikram@company.com',
        phone: '98765-43214',
        gender: 'Male',
        doj: '2022-01-10',
        rank: 'Finance Executive',
        department: 'Finance',
        manager: 'EMP006'
      },
      {
        code: 'EMP008',
        name: 'Anjali Desai',
        email: 'anjali@company.com',
        phone: '98765-43217',
        gender: 'Female',
        doj: '2025-08-15',
        rank: 'Data Analyst',
        department: 'Analytics',
        manager: 'EMP001'
      },
      {
        code: 'EMP009',
        name: 'Rahul Gupta',
        email: 'rahul@company.com',
        phone: '98765-43218',
        gender: 'Male',
        doj: '2024-05-01',
        rank: 'QA Engineer',
        department: 'Engineering',
        manager: 'EMP001'
      },
      {
        code: 'EMP003',
        name: 'Amit Patel',
        email: 'amit@company.com',
        phone: '98765-43212',
        gender: 'Male',
        doj: '2025-09-01',
        rank: 'Junior Engineer',
        department: 'Engineering',
        manager: 'EMP002'
      }
    ];

    const employeeIds = {};
    for (const emp of employees) {
      const id = uuidv4();
      employeeIds[emp.code] = id;
      const managerId = emp.manager ? employeeIds[emp.manager] : null;

      await dbRun(
        `INSERT OR IGNORE INTO employees 
         (id, employee_code, name, email, phone, gender, date_of_joining, rank, department, manager_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, emp.code, emp.name, emp.email, emp.phone, emp.gender, emp.doj, emp.rank, emp.department, managerId]
      );
    }

    // Create users (admin + employees)
    const adminHash = await bcrypt.hash('admin123', 10);
    const empHash = await bcrypt.hash('emp123', 10);

    const adminUserId = uuidv4();
    await dbRun(
      `INSERT OR IGNORE INTO users (id, username, password, email, role)
       VALUES (?, ?, ?, ?, ?)`,
      [adminUserId, 'admin', adminHash, 'admin@company.com', 'admin']
    );

    for (const emp of employees) {
      const userId = uuidv4();
      const empId = employeeIds[emp.code];
      await dbRun(
        `INSERT OR IGNORE INTO users (id, username, password, email, role, employee_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, emp.code.toLowerCase(), empHash, emp.email, 'employee', empId]
      );
    }

    // Create leave balances for all employees
    for (const emp of employees) {
      const empId = employeeIds[emp.code];
      const doj = new Date(emp.doj);
      const now = new Date();
      const monthsSinceJoining = (now.getFullYear() - doj.getFullYear()) * 12 + (now.getMonth() - doj.getMonth());
      
      for (const [code, ltId] of Object.entries(leaveTypeIds)) {
        const balanceId = uuidv4();
        let entitled = 0;
        let opening = 0;

        if (code === 'EL') {
          entitled = monthsSinceJoining < 12 ? 5 : 60;
        } else if (code === 'CL') {
          entitled = 15;
        } else if (code === 'HPL') {
          entitled = 20;
        } else if (code === 'RH') {
          entitled = 2;
        } else if (code === 'PL' && emp.gender === 'Male') {
          entitled = 0; // No children yet in sample data
        } else if (code === 'ML' && emp.gender === 'Female') {
          entitled = 0; // Not on maternity in sample data
        } else if (code === 'CCL' && emp.gender === 'Female') {
          entitled = 0; // No qualifying children in sample data
        }

        const taken = 0;
        const available = opening + entitled - taken;

        await dbRun(
          `INSERT OR IGNORE INTO leave_balances 
           (id, employee_id, leave_type_id, year, opening_balance, entitled_days, taken_days, available_days)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [balanceId, empId, ltId, 2026, opening, entitled, taken, available]
        );
      }
    }

    // Create gazetted holidays (8 holidays for 2026)
    const gazettedHolidays = [
      { date: '2026-01-26', name: 'Republic Day' },
      { date: '2026-03-25', name: 'Holi' },
      { date: '2026-04-14', name: 'Ambedkar Jayanti' },
      { date: '2026-05-01', name: 'May Day' },
      { date: '2026-08-15', name: 'Independence Day' },
      { date: '2026-09-10', name: 'Ganesh Chaturthi' },
      { date: '2026-10-02', name: 'Gandhi Jayanti' },
      { date: '2026-12-25', name: 'Christmas' }
    ];

    for (const gh of gazettedHolidays) {
      const id = uuidv4();
      await dbRun(
        `INSERT OR IGNORE INTO holidays (id, holiday_date, holiday_name, holiday_type, year)
         VALUES (?, ?, ?, ?, ?)`,
        [id, gh.date, gh.name, 'GH', 2026]
      );
    }

    // Create restricted holidays (20+ options, employees choose 2)
    const restrictedHolidayOptions = [
      { date: '2026-01-15', name: 'Makar Sankranti' },
      { date: '2026-02-11', name: 'Maha Shivaratri' },
      { date: '2026-03-10', name: 'Ugadi' },
      { date: '2026-03-20', name: 'Good Friday' },
      { date: '2026-03-29', name: 'Ram Navami' },
      { date: '2026-04-02', name: 'Eid ul-Fitr' },
      { date: '2026-04-10', name: 'Eid ul-Adha' },
      { date: '2026-05-15', name: 'Buddha Purnima' },
      { date: '2026-07-07', name: 'Muharram' },
      { date: '2026-08-22', name: 'Janmashtami' },
      { date: '2026-09-16', name: 'Milad-un-Nabi' },
      { date: '2026-09-22', name: 'Autumn Equinox' },
      { date: '2026-10-03', name: 'Dussehra' },
      { date: '2026-10-29', name: 'Diwali' },
      { date: '2026-11-01', name: 'Dev Deepavali' },
      { date: '2026-11-08', name: 'Guru Nanak Jayanti' },
      { date: '2026-12-01', name: 'Milad Feast' },
      { date: '2026-12-10', name: 'Bhai Dooj Festival' },
      { date: '2026-12-15', name: 'Winter Solstice' },
      { date: '2026-12-31', name: 'New Years Eve' }
    ];

    const rhIds = [];
    for (const rh of restrictedHolidayOptions) {
      const id = uuidv4();
      rhIds.push(id);
      await dbRun(
        `INSERT OR IGNORE INTO holidays (id, holiday_date, holiday_name, holiday_type, year)
         VALUES (?, ?, ?, ?, ?)`,
        [id, rh.date, rh.name, 'RH', 2026]
      );
    }

    // Assign restricted holidays to employees (each chooses 2)
    let rhIndex = 0;
    for (const emp of employees) {
      const empId = employeeIds[emp.code];
      for (let i = 0; i < 2; i++) {
        const id = uuidv4();
        const rhId = rhIds[rhIndex % rhIds.length];
        await dbRun(
          `INSERT OR IGNORE INTO restricted_holiday_selections (id, employee_id, holiday_id, year)
           VALUES (?, ?, ?, ?)`,
          [id, empId, rhId, 2026]
        );
        rhIndex++;
      }
    }

    // Create sample leave applications
    const sampleApplications = [
      { empCode: 'EMP001', leaveCode: 'CL', fromDate: '2026-02-05', toDate: '2026-02-06', reason: 'Personal work', status: 'approved' },
      { empCode: 'EMP002', leaveCode: 'EL', fromDate: '2026-03-01', toDate: '2026-03-05', reason: 'Annual vacation', status: 'pending' },
      { empCode: 'EMP003', leaveCode: 'CL', fromDate: '2026-02-15', toDate: '2026-02-15', reason: 'Medical appointment', status: 'approved' },
      { empCode: 'EMP004', leaveCode: 'HPL', fromDate: '2026-02-10', toDate: '2026-02-10', reason: 'Family matter', status: 'approved' },
      { empCode: 'EMP005', leaveCode: 'EL', fromDate: '2026-04-10', toDate: '2026-04-20', reason: 'Summer vacation', status: 'pending' },
      { empCode: 'EMP006', leaveCode: 'CL', fromDate: '2026-02-20', toDate: '2026-02-22', reason: 'Sick leave', status: 'rejected' },
      { empCode: 'EMP007', leaveCode: 'EL', fromDate: '2026-05-01', toDate: '2026-05-10', reason: 'Planned vacation', status: 'approved' },
      { empCode: 'EMP008', leaveCode: 'CL', fromDate: '2026-03-15', toDate: '2026-03-15', reason: 'Personal work', status: 'pending' },
      { empCode: 'EMP009', leaveCode: 'HPL', fromDate: '2026-02-25', toDate: '2026-02-26', reason: 'Travel', status: 'approved' },
      { empCode: 'EMP010', leaveCode: 'EL', fromDate: '2026-06-01', toDate: '2026-06-15', reason: 'Extended vacation', status: 'pending' }
    ];

    for (const app of sampleApplications) {
      const id = uuidv4();
      const empId = employeeIds[app.empCode];
      const ltId = leaveTypeIds[app.leaveCode];
      const fromDate = new Date(app.fromDate);
      const toDate = new Date(app.toDate);
      
      // Calculate working days (excluding Sundays)
      let workingDays = 0;
      let currentDate = new Date(fromDate);
      while (currentDate <= toDate) {
        if (currentDate.getDay() !== 0) { // 0 = Sunday
          workingDays++;
        }
        currentDate.setDate(currentDate.getDate() + 1);
      }

      const approverId = app.status === 'approved' ? employeeIds['EMP001'] : null;
      const approvalDate = app.status !== 'pending' ? new Date(app.fromDate) : null;

      await dbRun(
        `INSERT INTO leave_applications 
         (id, employee_id, leave_type_id, from_date, to_date, reason, status, working_days_count, approver_id, approval_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, empId, ltId, app.fromDate, app.toDate, app.reason, app.status, workingDays, approverId, approvalDate]
      );
    }

    console.log('✓ Database seeded successfully with sample data');
    console.log(`  - Created ${employees.length} employees`);
    console.log(`  - Created ${leaveTypes.length} leave types`);
    console.log(`  - Created ${gazettedHolidays.length} gazetted holidays`);
    console.log(`  - Created ${restrictedHolidayOptions.length} restricted holiday options`);
    console.log(`  - Created ${sampleApplications.length} sample leave applications`);

  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
};

if (require.main === module) {
  seedDatabase().then(() => {
    console.log('Seed complete');
    process.exit(0);
  }).catch(err => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = seedDatabase;
