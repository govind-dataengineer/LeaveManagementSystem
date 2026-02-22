const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { dbRun, dbGet, dbAll } = require('../database/db');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// Preview year-end processing
router.post('/preview', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const preview = await dbAll(
      `SELECT 
        e.employee_code, e.name, e.department,
        lt.code as leave_type,
        lb.available_days as current_balance,
        lt.carry_forward_limit,
        CASE 
          WHEN lb.available_days <= lt.carry_forward_limit THEN lb.available_days
          ELSE lt.carry_forward_limit
        END as carry_forward_amount,
        lt.annual_entitlement as new_entitlement
      FROM employees e
      JOIN leave_balances lb ON e.id = lb.employee_id AND lb.year = 2026
      JOIN leave_types lt ON lb.leave_type_id = lt.id
      WHERE e.status = 'active'
      ORDER BY e.name, lt.code`
    );

    res.json({ preview, current_year: 2026, next_year: 2027 });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to generate preview' });
  }
});

// Process year-end
router.post('/process', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const currentYear = 2026;
    const nextYear = 2027;
    const userId = req.user.id;

    // Check if already processed
    const existing = await dbGet(
      'SELECT id FROM year_end_history WHERE year = ?',
      [currentYear]
    );

    if (existing) {
      return res.status(400).json({ error: 'Year-end already processed for this year' });
    }

    // Archive current balances
    const balances = await dbAll(
      'SELECT * FROM leave_balances WHERE year = ?',
      [currentYear]
    );

    for (const balance of balances) {
      const archiveId = uuidv4();
      await dbRun(
        `INSERT INTO leave_balance_archive 
         (id, employee_id, leave_type_id, year, opening_balance, entitled_days, taken_days, available_days, carry_forward_days)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [archiveId, balance.employee_id, balance.leave_type_id, currentYear, 
         balance.opening_balance, balance.entitled_days, balance.taken_days, balance.available_days, 0]
      );
    }

    // Create new year balances with carry forward
    const employees = await dbAll('SELECT id FROM employees WHERE status = ?', ['active']);
    const leaveTypes = await dbAll('SELECT * FROM leave_types');

    for (const emp of employees) {
      for (const lt of leaveTypes) {
        const currentBalance = await dbGet(
          'SELECT available_days FROM leave_balances WHERE employee_id = ? AND leave_type_id = ? AND year = ?',
          [emp.id, lt.id, currentYear]
        );

        let carryForward = 0;
        if (currentBalance && currentBalance.available_days > 0) {
          carryForward = Math.min(currentBalance.available_days, lt.carry_forward_limit);
        }

        const newBalanceId = uuidv4();
        await dbRun(
          `INSERT INTO leave_balances 
           (id, employee_id, leave_type_id, year, opening_balance, entitled_days, taken_days, available_days)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [newBalanceId, emp.id, lt.id, nextYear, carryForward, lt.annual_entitlement, 0, carryForward + lt.annual_entitlement]
        );
      }
    }

    // Record year-end processing
    const historyId = uuidv4();
    const summary = `Processed ${employees.length} employees, archived ${balances.length} balance records`;
    await dbRun(
      `INSERT INTO year_end_history (id, year, processed_date, processed_by, status, summary)
       VALUES (?, ?, CURRENT_TIMESTAMP, ?, ?, ?)`,
      [historyId, currentYear, userId, 'completed', summary]
    );

    res.json({ message: 'Year-end processing completed', next_year: nextYear });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Year-end processing failed' });
  }
});

// Get year-end history
router.get('/history', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const history = await dbAll(
      'SELECT * FROM year_end_history ORDER BY year DESC'
    );
    res.json(history);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

module.exports = router;
