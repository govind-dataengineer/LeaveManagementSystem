const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { dbRun, dbGet, dbAll } = require('../database/db');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// Get settings
router.get('/', authMiddleware, async (req, res) => {
  try {
    const settings = await dbGet('SELECT * FROM system_settings LIMIT 1');
    res.json(settings || {});
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// Update settings
router.put('/', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { company_name, company_logo, current_year, max_el_carry_forward, max_hpl_carry_forward } = req.body;

    const existing = await dbGet('SELECT id FROM system_settings LIMIT 1');

    if (existing) {
      await dbRun(
        `UPDATE system_settings 
         SET company_name = ?, company_logo = ?, current_year = ?, 
             max_el_carry_forward = ?, max_hpl_carry_forward = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [company_name, company_logo, current_year, max_el_carry_forward, max_hpl_carry_forward, existing.id]
      );
    } else {
      const id = uuidv4();
      await dbRun(
        `INSERT INTO system_settings 
         (id, company_name, company_logo, current_year, max_el_carry_forward, max_hpl_carry_forward)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, company_name, company_logo, current_year, max_el_carry_forward, max_hpl_carry_forward]
      );
    }

    res.json({ message: 'Settings updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Get leave types
router.get('/leave-types', authMiddleware, async (req, res) => {
  try {
    const leaveTypes = await dbAll('SELECT * FROM leave_types ORDER BY code');
    res.json(leaveTypes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch leave types' });
  }
});

// Update leave type
router.put('/leave-types/:id', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { annual_entitlement, carry_forward_limit } = req.body;

    await dbRun(
      `UPDATE leave_types 
       SET annual_entitlement = ?, carry_forward_limit = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [annual_entitlement, carry_forward_limit, req.params.id]
    );

    res.json({ message: 'Leave type updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update leave type' });
  }
});

// Backup database
router.post('/backup', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const timestamp = new Date().toISOString();
    
    // Collect all important data for backup
    const backup_data = {
      timestamp,
      version: '1.0.0',
      employees: await dbAll('SELECT * FROM employees'),
      leave_types: await dbAll('SELECT * FROM leave_types'),
      leave_balances: await dbAll('SELECT * FROM leave_balances'),
      leave_applications: await dbAll('SELECT * FROM leave_applications'),
      holidays: await dbAll('SELECT * FROM holidays'),
      restricted_holiday_selections: await dbAll('SELECT * FROM restricted_holiday_selections'),
      system_settings: await dbAll('SELECT * FROM system_settings'),
      audit_logs: await dbAll('SELECT * FROM audit_logs'),
      year_end_history: await dbAll('SELECT * FROM year_end_history')
    };
    
    const backupName = `leave_backup_${timestamp.split('T')[0]}_${Date.now()}.json`;
    
    res.json({ 
      message: 'Backup created successfully',
      backup_name: backupName,
      timestamp,
      backup_data
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create backup' });
  }
});

module.exports = router;
