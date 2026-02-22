const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { dbRun, dbGet, dbAll } = require('../database/db');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// Get all employees
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { department, status, search } = req.query;
    let sql = 'SELECT * FROM employees WHERE 1=1';
    const params = [];

    if (department) {
      sql += ' AND department = ?';
      params.push(department);
    }
    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (search) {
      sql += ' AND (name LIKE ? OR employee_code LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const employees = await dbAll(sql, params);
    res.json(employees);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch employees' });
  }
});

// Get single employee with leave balances
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const employee = await dbGet('SELECT * FROM employees WHERE id = ?', [req.params.id]);
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    const balances = await dbAll(
      `SELECT lb.*, lt.code, lt.name FROM leave_balances lb
       JOIN leave_types lt ON lb.leave_type_id = lt.id
       WHERE lb.employee_id = ? AND lb.year = ?`,
      [req.params.id, 2026]
    );

    res.json({ ...employee, leave_balances: balances });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch employee' });
  }
});

// Create employee
router.post('/', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { employee_code, name, email, phone, gender, date_of_joining, rank, department, manager_id } = req.body;

    if (!employee_code || !name || !date_of_joining) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const id = uuidv4();
    await dbRun(
      `INSERT INTO employees 
       (id, employee_code, name, email, phone, gender, date_of_joining, rank, department, manager_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, employee_code, name, email, phone, gender, date_of_joining, rank, department, manager_id]
    );

    // Initialize leave balances
    const leaveTypes = await dbAll('SELECT * FROM leave_types');
    const doj = new Date(date_of_joining);
    const now = new Date();
    const monthsSinceJoining = (now.getFullYear() - doj.getFullYear()) * 12 + (now.getMonth() - doj.getMonth());

    for (const lt of leaveTypes) {
      if (lt.gender_restriction !== 'All' && lt.gender_restriction !== gender) {
        continue;
      }

      let entitled = 0;
      if (lt.code === 'EL') {
        entitled = monthsSinceJoining < 12 ? 5 : 60;
      } else {
        entitled = lt.annual_entitlement;
      }

      const balanceId = uuidv4();
      await dbRun(
        `INSERT INTO leave_balances 
         (id, employee_id, leave_type_id, year, opening_balance, entitled_days, taken_days, available_days)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [balanceId, id, lt.id, 2026, 0, entitled, 0, entitled]
      );
    }

    res.status(201).json({ id, employee_code, name, message: 'Employee created successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create employee' });
  }
});

// Update employee
router.put('/:id', authMiddleware, roleMiddleware(['admin', 'manager']), async (req, res) => {
  try {
    const { name, email, phone, rank, department } = req.body;
    
    await dbRun(
      `UPDATE employees SET name = ?, email = ?, phone = ?, rank = ?, department = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, email, phone, rank, department, req.params.id]
    );

    res.json({ message: 'Employee updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update employee' });
  }
});

// Delete employee (soft delete)
router.delete('/:id', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    await dbRun(
      'UPDATE employees SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['inactive', req.params.id]
    );

    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete employee' });
  }
});

// Bulk import employees
router.post('/import', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { employees } = req.body;

    if (!Array.isArray(employees) || employees.length === 0) {
      return res.status(400).json({ error: 'No employees provided' });
    }

    let imported = 0;
    let failed = 0;

    for (const emp of employees) {
      try {
        const id = uuidv4();
        await dbRun(
          `INSERT INTO employees 
           (id, employee_code, name, email, phone, gender, date_of_joining, rank, department)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, emp.employee_code, emp.name, emp.email, emp.phone, emp.gender, emp.date_of_joining, emp.rank, emp.department]
        );
        imported++;
      } catch (err) {
        failed++;
      }
    }

    res.json({ imported, failed, message: `Imported ${imported} employees, ${failed} failed` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Import failed' });
  }
});

module.exports = router;
