const express = require('express');
const router = express.Router();
const { dbGet, dbAll } = require('../database/db');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// Leave balance report
router.get('/leave-balance', authMiddleware, roleMiddleware(['admin', 'manager']), async (req, res) => {
  try {
    const { department, year } = req.query;
    const reportYear = year || 2026;

    let sql = `SELECT 
      e.id, e.employee_code, e.name, e.department,
      GROUP_CONCAT(
        lt.code || ':' || COALESCE(lb.available_days, 0), ','
      ) as leave_balances
    FROM employees e
    LEFT JOIN leave_balances lb ON e.id = lb.employee_id AND lb.year = ?
    LEFT JOIN leave_types lt ON lb.leave_type_id = lt.id
    WHERE e.status = 'active'`;
    
    const params = [reportYear];

    if (department) {
      sql += ' AND e.department = ?';
      params.push(department);
    }

    sql += ' GROUP BY e.id ORDER BY e.name';

    const report = await dbAll(sql, params);
    res.json(report);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

// Leave utilization report
router.get('/leave-utilization', authMiddleware, roleMiddleware(['admin', 'manager']), async (req, res) => {
  try {
    const { year } = req.query;
    const reportYear = year || 2026;

    const report = await dbAll(
      `SELECT 
        e.employee_code, e.name, e.department,
        lt.code as leave_type, lt.name as leave_name,
        lb.entitled_days, lb.taken_days, lb.available_days,
        ROUND((lb.taken_days * 100.0 / NULLIF(lb.entitled_days, 0)), 1) as utilization_percent
      FROM employees e
      JOIN leave_balances lb ON e.id = lb.employee_id AND lb.year = ?
      JOIN leave_types lt ON lb.leave_type_id = lt.id
      WHERE e.status = 'active'
      ORDER BY e.name, lt.code`,
      [reportYear]
    );

    res.json(report);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to generate utilization report' });
  }
});

// Department-wise report
router.get('/department-wise', authMiddleware, roleMiddleware(['admin', 'manager']), async (req, res) => {
  try {
    const report = await dbAll(
      `SELECT 
        e.department,
        COUNT(DISTINCT e.id) as employee_count,
        SUM(lb.entitled_days) as total_entitled,
        SUM(lb.taken_days) as total_taken,
        SUM(lb.available_days) as total_available,
        ROUND((SUM(lb.taken_days) * 100.0 / NULLIF(SUM(lb.entitled_days), 0)), 1) as utilization_percent
      FROM employees e
      LEFT JOIN leave_balances lb ON e.id = lb.employee_id AND lb.year = 2026
      WHERE e.status = 'active'
      GROUP BY e.department
      ORDER BY e.department`
    );

    res.json(report);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to generate department report' });
  }
});

// Year-end summary report
router.get('/year-end-summary', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const report = await dbAll(
      `SELECT 
        e.employee_code, e.name, e.department,
        lt.code as leave_type,
        lb.available_days as current_balance,
        CASE 
          WHEN lt.code = 'EL' THEN MIN(lb.available_days, 30)
          WHEN lt.code = 'HPL' THEN MIN(lb.available_days, 20)
          ELSE 0
        END as carry_forward_eligible
      FROM employees e
      JOIN leave_balances lb ON e.id = lb.employee_id AND lb.year = 2026
      JOIN leave_types lt ON lb.leave_type_id = lt.id
      WHERE e.status = 'active' AND lb.available_days > 0
      ORDER BY e.name, lt.code`
    );

    res.json(report);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to generate year-end summary' });
  }
});

// Export endpoint (returns data for export to PDF/Excel)
router.post('/export', authMiddleware, roleMiddleware(['admin', 'manager']), async (req, res) => {
  try {
    const { report_type, year, format } = req.body;
    const reportYear = year || 2026;

    let report = [];

    if (report_type === 'leave-balance') {
      report = await dbAll(
        `SELECT e.employee_code, e.name, e.department, lb.entitled_days, lb.taken_days, lb.available_days, lt.code
         FROM employees e
         LEFT JOIN leave_balances lb ON e.id = lb.employee_id AND lb.year = ?
         LEFT JOIN leave_types lt ON lb.leave_type_id = lt.id
         WHERE e.status = 'active'
         ORDER BY e.name`,
        [reportYear]
      );
    }

    // Format data for export
    const exportData = {
      report_type,
      year: reportYear,
      format,
      data: report,
      generated_at: new Date().toISOString()
    };

    res.json(exportData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to export report' });
  }
});

module.exports = router;
