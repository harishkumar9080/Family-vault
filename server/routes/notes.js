const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken, requireHost } = require('../middleware/auth');

// Format current date and time in user-friendly format e.g. "25 Aug 2026, 10:32 AM"
function getDefaultDateTime() {
  const now = new Date();
  return now.toLocaleString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function getCurrentMonthYear() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

// GET /api/notes - List all monthly notes
router.get('/', verifyToken, (req, res) => {
  const notes = db.prepare(`
    SELECT 
      n.id, 
      n.month_year, 
      n.title, 
      n.content, 
      n.entry_date_time, 
      n.created_by, 
      u.full_name as author_name,
      n.created_at,
      n.updated_at
    FROM monthly_notes n
    LEFT JOIN users u ON n.created_by = u.id
    ORDER BY n.month_year DESC, n.id DESC
  `).all();

  res.json({ notes });
});

// GET /api/notes/current - Get current month's note or empty template
router.get('/current', verifyToken, (req, res) => {
  const currentMonth = getCurrentMonthYear();
  const note = db.prepare(`
    SELECT 
      n.id, 
      n.month_year, 
      n.title, 
      n.content, 
      n.entry_date_time, 
      n.created_by, 
      u.full_name as author_name,
      n.created_at,
      n.updated_at
    FROM monthly_notes n
    LEFT JOIN users u ON n.created_by = u.id
    WHERE n.month_year = ?
  `).get(currentMonth);

  if (note) {
    return res.json({ note, isNewMonth: false });
  }

  // Return new template with default date and time
  res.json({
    note: {
      id: null,
      month_year: currentMonth,
      title: `Monthly Meeting & Savings Log — ${new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })}`,
      content: '',
      entry_date_time: getDefaultDateTime(),
      author_name: req.user.full_name,
      created_by: req.user.id
    },
    isNewMonth: true
  });
});

// GET /api/notes/:monthYear - Get note for specific month
router.get('/:monthYear', verifyToken, (req, res) => {
  const { monthYear } = req.params;
  const note = db.prepare(`
    SELECT 
      n.id, 
      n.month_year, 
      n.title, 
      n.content, 
      n.entry_date_time, 
      n.created_by, 
      u.full_name as author_name,
      n.created_at,
      n.updated_at
    FROM monthly_notes n
    LEFT JOIN users u ON n.created_by = u.id
    WHERE n.month_year = ?
  `).get(monthYear);

  if (!note) {
    return res.json({
      note: {
        id: null,
        month_year: monthYear,
        title: '',
        content: '',
        entry_date_time: getDefaultDateTime(),
        author_name: req.user.full_name,
        created_by: req.user.id
      },
      exists: false
    });
  }

  res.json({ note, exists: true });
});

// POST /api/notes - Host only: Save or update monthly note
router.post('/', verifyToken, requireHost, (req, res) => {
  const { 
    month_year = getCurrentMonthYear(), 
    title = '', 
    content = '', 
    entry_date_time = getDefaultDateTime() 
  } = req.body;

  if (!content.trim() && !title.trim()) {
    return res.status(400).json({ error: 'Note title or content is required.' });
  }

  const existing = db.prepare('SELECT id FROM monthly_notes WHERE month_year = ?').get(month_year);

  if (existing) {
    // Update existing note
    db.prepare(`
      UPDATE monthly_notes 
      SET title = ?, content = ?, entry_date_time = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(title.trim(), content.trim(), entry_date_time.trim(), existing.id);

    const updated = db.prepare(`
      SELECT n.*, u.full_name as author_name 
      FROM monthly_notes n 
      LEFT JOIN users u ON n.created_by = u.id 
      WHERE n.id = ?
    `).get(existing.id);

    return res.json({
      message: `Note for ${month_year} updated successfully.`,
      note: updated
    });
  }

  // Insert new monthly note
  const insert = db.prepare(`
    INSERT INTO monthly_notes (month_year, title, content, entry_date_time, created_by)
    VALUES (?, ?, ?, ?, ?)
  `);

  const result = insert.run(
    month_year,
    title.trim(),
    content.trim(),
    entry_date_time.trim() || getDefaultDateTime(),
    req.user.id
  );

  const newNote = db.prepare(`
    SELECT n.*, u.full_name as author_name 
    FROM monthly_notes n 
    LEFT JOIN users u ON n.created_by = u.id 
    WHERE n.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json({
    message: `Note for ${month_year} saved successfully.`,
    note: newNote
  });
});

// DELETE /api/notes/:id - Host only: Delete monthly note
router.delete('/:id', verifyToken, requireHost, (req, res) => {
  const noteId = parseInt(req.params.id, 10);
  const existing = db.prepare('SELECT id, month_year FROM monthly_notes WHERE id = ?').get(noteId);

  if (!existing) {
    return res.status(404).json({ error: 'Note record not found.' });
  }

  db.prepare('DELETE FROM monthly_notes WHERE id = ?').run(noteId);
  res.json({ message: `Deleted note record for ${existing.month_year}.` });
});

module.exports = router;
