const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { dbRun, dbGet, dbAll } = require('../database/db');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// Helper function to calculate working days
const calculateWorkingDays = async (fromDate, toDate) => {
  const from = new Date(fromDate);
  const to = new Date(toDate);
  let workingDays = 0;
  const holidays = await dbAll(
    `SELECT holiday_date FROM holidays WHERE holiday_type = 'GH' 
     AND holiday_date >= ? AND holiday_date <= ?`,
    [fromDate, toDate]
  );
  const holidayDates = new Set(holidays.map(h => h.holiday_date));

  let current = new Date(from);
  while (current <= to) {
    const dayOfWeek = current.getDay();
    const dateStr = current.toISOString().split('T')[0];
    
    if (dayOfWeek !== 0 && !holidayDates.has(dateStr)) {
      workingDays++;
    }
    current.setDate(current.getDate() + 1);
  }

  return workingDays;
};

// Get leave balance for employee
router.get('/balance/:employeeId', authMiddleware, async (req, res) => {
  try {
    const balances = await dbAll(
      `SELECT lb.*, lt.code, lt.name FROM leave_balances lb
       JOIN leave_types lt ON lb.leave_type_id = lt.id
       WHERE lb.employee_id = ? AND lb.year = ?
       ORDER BY lt.code`,
      [req.params.employeeId, 2026]
    );

    if (balances.length === 0) {
      return res.status(404).json({ error: 'No leave balances found' });
    }

    res.json(balances);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch leave balance' });
  }
});

// Get all leave applications
router.get('/applications', authMiddleware, async (req, res) => {
  try {
    const { employee_id, status, from_date, to_date } = req.query;
    let sql = `SELECT la.*, e.name as employee_name, lt.code as leave_type_code
               FROM leave_applications la
               JOIN employees e ON la.employee_id = e.id
               JOIN leave_types lt ON la.leave_type_id = lt.id
               WHERE 1=1`;
    const params = [];

    if (employee_id) {
      sql += ' AND la.employee_id = ?';
      params.push(employee_id);
    }
    if (status) {
      sql += ' AND la.status = ?';
      params.push(status);
    }
    if (from_date) {
      sql += ' AND la.from_date >= ?';
      params.push(from_date);
    }
    if (to_date) {
      sql += ' AND la.to_date <= ?';
      params.push(to_date);
    }

    sql += ' ORDER BY la.created_at DESC';
    const applications = await dbAll(sql, params);
    res.json(applications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// Get single application
router.get('/applications/:id', authMiddleware, async (req, res) => {
  try {
    const application = await dbGet(
      `SELECT la.*, e.name as employee_name, lt.code as leave_type_code
       FROM leave_applications la
       JOIN employees e ON la.employee_id = e.id
       JOIN leave_types lt ON la.leave_type_id = lt.id
       WHERE la.id = ?`,
      [req.params.id]
    );

    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    res.json(application);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch application' });
  }
});

// Apply leave
router.post('/apply', authMiddleware, async (req, res) => {
  try {
    const { employee_id, leave_type_id, from_date, to_date, reason } = req.body;

    if (!employee_id || !leave_type_id || !from_date || !to_date) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Validate dates
    if (new Date(from_date) > new Date(to_date)) {
      return res.status(400).json({ error: 'from_date must be before to_date' });
    }

    // Check for overlapping applications
    const overlapping = await dbGet(
      `SELECT id FROM leave_applications 
       WHERE employee_id = ? AND status = 'approved'
       AND ((from_date <= ? AND to_date >= ?)
            OR (from_date <= ? AND to_date >= ?)
            OR (from_date >= ? AND to_date <= ?))`,
      [employee_id, to_date, from_date, to_date, from_date, from_date, to_date]
    );

    if (overlapping) {
      return res.status(400).json({ error: 'Overlapping leave application exists' });
    }

    // Calculate working days
    const workingDays = await calculateWorkingDays(from_date, to_date);

    // Get current balance
    const balance = await dbGet(
      `SELECT * FROM leave_balances 
       WHERE employee_id = ? AND leave_type_id = ? AND year = ?`,
      [employee_id, leave_type_id, 2026]
    );

    if (!balance) {
      return res.status(400).json({ error: 'Leave type not applicable for this employee' });
    }

    // Create application
    const id = uuidv4();
    await dbRun(
      `INSERT INTO leave_applications 
       (id, employee_id, leave_type_id, from_date, to_date, reason, working_days_count)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, employee_id, leave_type_id, from_date, to_date, reason, workingDays]
    );

    res.status(201).json({ id, message: 'Leave application submitted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to apply leave' });
  }
});

// Approve/Reject application
router.put('/applications/:id', authMiddleware, roleMiddleware(['admin', 'manager']), async (req, res) => {
  try {
    const { status, reason } = req.body;
    const approver_id = req.user.id;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const application = await dbGet('SELECT * FROM leave_applications WHERE id = ?', [req.params.id]);
    
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    if (status === 'approved') {
      // Update leave balance
      const balance = await dbGet(
        `SELECT * FROM leave_balances 
         WHERE employee_id = ? AND leave_type_id = ? AND year = ?`,
        [application.employee_id, application.leave_type_id, 2026]
      );

      if (balance.available_days < application.working_days_count) {
        return res.status(400).json({ error: 'Insufficient leave balance' });
      }

      const newTaken = balance.taken_days + application.working_days_count;
      const newAvailable = balance.opening_balance + balance.entitled_days - newTaken;

      await dbRun(
        `UPDATE leave_balances 
         SET taken_days = ?, available_days = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [newTaken, newAvailable, balance.id]
      );
    }

    await dbRun(
      `UPDATE leave_applications 
       SET status = ?, approver_id = ?, approval_date = CURRENT_TIMESTAMP, approval_reason = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [status, approver_id, reason, req.params.id]
    );

    res.json({ message: `Application ${status}` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update application' });
  }
});

// Cancel application
router.delete('/applications/:id', authMiddleware, async (req, res) => {
  try {
    const application = await dbGet('SELECT * FROM leave_applications WHERE id = ?', [req.params.id]);
    
    if (application.status === 'approved') {
      // Restore balance
      const balance = await dbGet(
        `SELECT * FROM leave_balances 
         WHERE employee_id = ? AND leave_type_id = ? AND year = ?`,
        [application.employee_id, application.leave_type_id, 2026]
      );

      const newTaken = balance.taken_days - application.working_days_count;
      const newAvailable = balance.opening_balance + balance.entitled_days - newTaken;

      await dbRun(
        `UPDATE leave_balances 
         SET taken_days = ?, available_days = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [newTaken, newAvailable, balance.id]
      );
    }

    await dbRun(
      'UPDATE leave_applications SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['cancelled', req.params.id]
    );

    res.json({ message: 'Application cancelled' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to cancel application' });
  }
});

module.exports = router;
