const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { dbRun, dbGet, dbAll } = require('../database/db');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// Get holidays by year
router.get('/', authMiddleware, async (req, res) => {
  try {
    const year = req.query.year || 2026;
    const holidays = await dbAll(
      'SELECT * FROM holidays WHERE year = ? ORDER BY holiday_date',
      [year]
    );
    res.json(holidays);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch holidays' });
  }
});

// Create holiday
router.post('/', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { holiday_date, holiday_name, holiday_type, year, description } = req.body;

    if (!holiday_date || !holiday_name || !holiday_type) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const id = uuidv4();
    await dbRun(
      `INSERT INTO holidays (id, holiday_date, holiday_name, holiday_type, year, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, holiday_date, holiday_name, holiday_type, year, description]
    );

    res.status(201).json({ id, holiday_date, holiday_name });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create holiday' });
  }
});

// Update holiday
router.put('/:id', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    const { holiday_name, description } = req.body;

    await dbRun(
      `UPDATE holidays SET holiday_name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [holiday_name, description, req.params.id]
    );

    res.json({ message: 'Holiday updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update holiday' });
  }
});

// Delete holiday
router.delete('/:id', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
  try {
    await dbRun('DELETE FROM holidays WHERE id = ?', [req.params.id]);
    res.json({ message: 'Holiday deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete holiday' });
  }
});

module.exports = router;
