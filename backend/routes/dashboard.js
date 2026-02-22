const express = require('express');
const router = express.Router();
const { dbGet, dbAll } = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

// Get dashboard statistics
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const totalEmployees = await dbGet('SELECT COUNT(*) as count FROM employees WHERE status = ?', ['active']);
    
    const pendingApprovals = await dbGet(
      'SELECT COUNT(*) as count FROM leave_applications WHERE status = ?',
      ['pending']
    );

    const onLeaveToday = await dbGet(
      `SELECT COUNT(DISTINCT employee_id) as count FROM leave_applications 
       WHERE status = 'approved' AND from_date <= DATE('now') AND to_date >= DATE('now')`
    );

    const leaveBreakdown = await dbAll(
      `SELECT lt.code, lt.name, COUNT(la.id) as count
       FROM leave_types lt
       LEFT JOIN leave_applications la ON lt.id = la.leave_type_id AND la.status = 'approved'
       GROUP BY lt.id`
    );

    res.json({
      total_employees: totalEmployees?.count || 0,
      pending_approvals: pendingApprovals?.count || 0,
      on_leave_today: onLeaveToday?.count || 0,
      leave_breakdown: leaveBreakdown
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
});

// Get employees on leave today
router.get('/on-leave-today', authMiddleware, async (req, res) => {
  try {
    const employees = await dbAll(
      `SELECT e.id, e.employee_code, e.name, lt.code as leave_type
       FROM leave_applications la
       JOIN employees e ON la.employee_id = e.id
       JOIN leave_types lt ON la.leave_type_id = lt.id
       WHERE la.status = 'approved' 
       AND from_date <= DATE('now') 
       AND to_date >= DATE('now')
       ORDER BY e.name`
    );
    res.json(employees);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch on-leave list' });
  }
});

// Get recent applications
router.get('/recent-applications', authMiddleware, async (req, res) => {
  try {
    const applications = await dbAll(
      `SELECT la.id, e.name, lt.code as leave_type, la.status, la.from_date, la.to_date, la.created_at
       FROM leave_applications la
       JOIN employees e ON la.employee_id = e.id
       JOIN leave_types lt ON la.leave_type_id = lt.id
       ORDER BY la.created_at DESC
       LIMIT 10`
    );
    res.json(applications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch recent applications' });
  }
});

// Get chart data
router.get('/charts-data', authMiddleware, async (req, res) => {
  try {
    // Leave type usage
    const leaveUsage = await dbAll(
      `SELECT lt.code, lt.name, COUNT(la.id) as applications, SUM(la.working_days_count) as total_days
       FROM leave_types lt
       LEFT JOIN leave_applications la ON lt.id = la.leave_type_id AND la.status = 'approved'
       GROUP BY lt.id
       ORDER BY applications DESC`
    );

    // Department-wise leave
    const departmentLeave = await dbAll(
      `SELECT e.department, COUNT(DISTINCT e.id) as employee_count, SUM(la.working_days_count) as total_leave_days
       FROM employees e
       LEFT JOIN leave_applications la ON e.id = la.employee_id AND la.status = 'approved'
       WHERE e.status = 'active'
       GROUP BY e.department
       ORDER BY total_leave_days DESC`
    );

    // Monthly trend
    const monthlyTrend = await dbAll(
      `SELECT 
         strftime('%Y-%m', la.from_date) as month,
         COUNT(la.id) as applications,
         SUM(la.working_days_count) as total_days
       FROM leave_applications la
       WHERE la.status = 'approved'
       GROUP BY month
       ORDER BY month`
    );

    res.json({
      leave_usage: leaveUsage,
      department_leave: departmentLeave,
      monthly_trend: monthlyTrend
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch charts data' });
  }
});

module.exports = router;
