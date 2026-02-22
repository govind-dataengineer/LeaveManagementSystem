const { db, dbRun, dbGet, dbAll } = require('./db');
const fs = require('fs');
const path = require('path');

const initializeDatabase = async () => {
  console.log('Initializing database schema...');

  const schema = `
    -- System Settings
    CREATE TABLE IF NOT EXISTS system_settings (
      id TEXT PRIMARY KEY,
      current_year INTEGER DEFAULT 2026,
      company_name TEXT DEFAULT 'Company Name',
      company_logo TEXT,
      max_el_carry_forward INTEGER DEFAULT 30,
      max_hpl_carry_forward INTEGER DEFAULT 20,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Users
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      email TEXT,
      role TEXT CHECK(role IN ('admin', 'manager', 'employee')) DEFAULT 'employee',
      employee_id TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(employee_id) REFERENCES employees(id)
    );

    -- Employees
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      employee_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      gender TEXT CHECK(gender IN ('Male', 'Female', 'Other')),
      date_of_joining DATE NOT NULL,
      rank TEXT,
      department TEXT,
      manager_id TEXT,
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'resigned')),
      address TEXT,
      city TEXT,
      state TEXT,
      country TEXT,
      postal_code TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(manager_id) REFERENCES employees(id)
    );

    -- Leave Types
    CREATE TABLE IF NOT EXISTS leave_types (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      annual_entitlement INTEGER NOT NULL,
      carry_forward_limit INTEGER DEFAULT 0,
      gender_restriction TEXT CHECK(gender_restriction IN ('All', 'Male', 'Female')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Leave Balances
    CREATE TABLE IF NOT EXISTS leave_balances (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL,
      leave_type_id TEXT NOT NULL,
      year INTEGER NOT NULL,
      opening_balance DECIMAL(10,2) DEFAULT 0,
      entitled_days INTEGER DEFAULT 0,
      taken_days DECIMAL(10,2) DEFAULT 0,
      available_days DECIMAL(10,2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(employee_id, leave_type_id, year),
      FOREIGN KEY(employee_id) REFERENCES employees(id),
      FOREIGN KEY(leave_type_id) REFERENCES leave_types(id)
    );

    -- Leave Applications
    CREATE TABLE IF NOT EXISTS leave_applications (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL,
      leave_type_id TEXT NOT NULL,
      from_date DATE NOT NULL,
      to_date DATE NOT NULL,
      reason TEXT,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'cancelled')),
      working_days_count DECIMAL(10,2),
      approver_id TEXT,
      approval_date TIMESTAMP,
      approval_reason TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(employee_id) REFERENCES employees(id),
      FOREIGN KEY(leave_type_id) REFERENCES leave_types(id),
      FOREIGN KEY(approver_id) REFERENCES employees(id)
    );

    -- Holidays (Gazetted and Restricted)
    CREATE TABLE IF NOT EXISTS holidays (
      id TEXT PRIMARY KEY,
      holiday_date DATE NOT NULL,
      holiday_name TEXT NOT NULL,
      holiday_type TEXT CHECK(holiday_type IN ('GH', 'RH')),
      year INTEGER NOT NULL,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(holiday_date, year)
    );

    -- Restricted Holiday Selections
    CREATE TABLE IF NOT EXISTS restricted_holiday_selections (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL,
      holiday_id TEXT NOT NULL,
      year INTEGER NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(employee_id, holiday_id),
      FOREIGN KEY(employee_id) REFERENCES employees(id),
      FOREIGN KEY(holiday_id) REFERENCES holidays(id)
    );

    -- Leave Balance Archive
    CREATE TABLE IF NOT EXISTS leave_balance_archive (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL,
      leave_type_id TEXT NOT NULL,
      year INTEGER NOT NULL,
      opening_balance DECIMAL(10,2),
      entitled_days INTEGER,
      taken_days DECIMAL(10,2),
      available_days DECIMAL(10,2),
      carry_forward_days DECIMAL(10,2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(employee_id) REFERENCES employees(id),
      FOREIGN KEY(leave_type_id) REFERENCES leave_types(id)
    );

    -- Audit Logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT,
      entity_id TEXT,
      old_values TEXT,
      new_values TEXT,
      ip_address TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    -- Year-End Processing History
    CREATE TABLE IF NOT EXISTS year_end_history (
      id TEXT PRIMARY KEY,
      year INTEGER NOT NULL UNIQUE,
      processed_date TIMESTAMP,
      processed_by TEXT,
      status TEXT,
      summary TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(processed_by) REFERENCES users(id)
    );

    -- Create indexes for performance
    CREATE INDEX IF NOT EXISTS idx_employees_dept ON employees(department);
    CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status);
    CREATE INDEX IF NOT EXISTS idx_leave_applications_employee ON leave_applications(employee_id);
    CREATE INDEX IF NOT EXISTS idx_leave_applications_status ON leave_applications(status);
    CREATE INDEX IF NOT EXISTS idx_leave_applications_dates ON leave_applications(from_date, to_date);
    CREATE INDEX IF NOT EXISTS idx_leave_balances_employee ON leave_balances(employee_id);
    CREATE INDEX IF NOT EXISTS idx_leave_balances_year ON leave_balances(year);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
  `;

  // Execute schema
  const statements = schema.split(';').filter(s => s.trim());
  
  for (const statement of statements) {
    try {
      await dbRun(statement);
    } catch (error) {
      if (!error.message.includes('already exists')) {
        console.error('Error executing schema:', error);
        throw error;
      }
    }
  }

  console.log('✓ Database schema initialized successfully');
};

if (require.main === module) {
  initializeDatabase().then(() => {
    console.log('Database initialization complete');
    process.exit(0);
  }).catch(err => {
    console.error('Database initialization failed:', err);
    process.exit(1);
  });
}

module.exports = initializeDatabase;
