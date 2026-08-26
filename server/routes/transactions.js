const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken, requireHost } = require('../middleware/auth');

// GET /api/transactions
// Host can see all (or filtered). Member can strictly only see their own.
router.get('/', verifyToken, (req, res) => {
  const { userId, type, startDate, endDate, search, limit = 100 } = req.query;

  let query = `
    SELECT 
      t.id, 
      t.user_id, 
      u.full_name as member_name, 
      u.username as member_username,
      u.relationship as member_relationship,
      t.date, 
      t.amount, 
      t.type, 
      t.notes, 
      t.category, 
      t.created_by, 
      cb.full_name as created_by_name,
      t.created_at
    FROM transactions t
    JOIN users u ON t.user_id = u.id
    LEFT JOIN users cb ON t.created_by = cb.id
    WHERE 1=1
  `;
  const params = [];

  // Security check: if member, force filter to their own user_id
  if (req.user.role === 'member') {
    query += ' AND t.user_id = ?';
    params.push(req.user.id);
  } else if (userId && req.user.role === 'host') {
    query += ' AND t.user_id = ?';
    params.push(parseInt(userId, 10));
  }

  if (type && ['deposit', 'monthly_savings', 'withdrawal'].includes(type)) {
    query += ' AND t.type = ?';
    params.push(type);
  }

  if (startDate) {
    query += ' AND t.date >= ?';
    params.push(startDate);
  }

  if (endDate) {
    query += ' AND t.date <= ?';
    params.push(endDate);
  }

  if (search) {
    query += ' AND (t.notes LIKE ? OR t.category LIKE ? OR u.full_name LIKE ?)';
    const term = `%${search.trim()}%`;
    params.push(term, term, term);
  }

  query += ' ORDER BY t.date DESC, t.id DESC LIMIT ?';
  params.push(parseInt(limit, 10));

  const transactions = db.prepare(query).all(...params);

  res.json({
    count: transactions.length,
    transactions: transactions.map(t => ({
      ...t,
      amount: Number(t.amount.toFixed(2))
    }))
  });
});

// GET /api/transactions/:id
router.get('/:id', verifyToken, (req, res) => {
  const txId = parseInt(req.params.id, 10);
  const tx = db.prepare(`
    SELECT 
      t.id, 
      t.user_id, 
      u.full_name as member_name, 
      u.username as member_username,
      t.date, 
      t.amount, 
      t.type, 
      t.notes, 
      t.category, 
      t.created_by, 
      t.created_at
    FROM transactions t
    JOIN users u ON t.user_id = u.id
    WHERE t.id = ?
  `).get(txId);

  if (!tx) {
    return res.status(404).json({ error: 'Transaction record not found.' });
  }

  // If member, ensure they own this transaction
  if (req.user.role === 'member' && tx.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Access Denied: You do not have permission to view this transaction.' });
  }

  res.json({
    transaction: {
      ...tx,
      amount: Number(tx.amount.toFixed(2))
    }
  });
});

// POST /api/transactions - Host only: Record a new deposit, savings, or withdrawal
router.post('/', verifyToken, requireHost, (req, res) => {
  const { user_id, date, amount, type, notes = '', category = 'General Savings' } = req.body;

  if (!user_id || !date || amount === undefined || !type) {
    return res.status(400).json({ error: 'Member, Date, Amount, and Transaction Type are required.' });
  }

  const numericAmount = parseFloat(amount);
  if (isNaN(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be a positive number greater than 0.' });
  }

  if (!['deposit', 'monthly_savings', 'withdrawal'].includes(type)) {
    return res.status(400).json({ error: 'Type must be "deposit", "monthly_savings", or "withdrawal".' });
  }

  // Verify target user exists
  const targetUser = db.prepare('SELECT id, full_name FROM users WHERE id = ?').get(parseInt(user_id, 10));
  if (!targetUser) {
    return res.status(404).json({ error: 'Selected family member does not exist.' });
  }

  const insert = db.prepare(`
    INSERT INTO transactions (user_id, date, amount, type, notes, category, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const result = insert.run(
    targetUser.id,
    date,
    numericAmount,
    type,
    notes.trim(),
    category.trim() || 'General Savings',
    req.user.id
  );

  const createdTx = db.prepare(`
    SELECT t.*, u.full_name as member_name 
    FROM transactions t 
    JOIN users u ON t.user_id = u.id 
    WHERE t.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json({
    message: `Recorded ${type.replace('_', ' ')} of ₹${numericAmount.toFixed(2)} for ${targetUser.full_name}.`,
    transaction: createdTx
  });
});

// PUT /api/transactions/:id - Host only: Edit an existing transaction
router.put('/:id', verifyToken, requireHost, (req, res) => {
  const txId = parseInt(req.params.id, 10);
  const { user_id, date, amount, type, notes, category } = req.body;

  const existing = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId);
  if (!existing) {
    return res.status(404).json({ error: 'Transaction record not found.' });
  }

  let updatedUserId = existing.user_id;
  if (user_id) {
    const userCheck = db.prepare('SELECT id FROM users WHERE id = ?').get(parseInt(user_id, 10));
    if (!userCheck) {
      return res.status(400).json({ error: 'Invalid family member selected.' });
    }
    updatedUserId = userCheck.id;
  }

  const updatedDate = date || existing.date;
  const updatedAmount = amount !== undefined ? parseFloat(amount) : existing.amount;
  if (isNaN(updatedAmount) || updatedAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be greater than 0.' });
  }

  const updatedType = type || existing.type;
  if (!['deposit', 'monthly_savings', 'withdrawal'].includes(updatedType)) {
    return res.status(400).json({ error: 'Invalid transaction type.' });
  }

  const updatedNotes = notes !== undefined ? notes.trim() : existing.notes;
  const updatedCategory = category !== undefined ? category.trim() : existing.category;

  db.prepare(`
    UPDATE transactions 
    SET user_id = ?, date = ?, amount = ?, type = ?, notes = ?, category = ?
    WHERE id = ?
  `).run(
    updatedUserId,
    updatedDate,
    updatedAmount,
    updatedType,
    updatedNotes,
    updatedCategory,
    txId
  );

  const updatedTx = db.prepare(`
    SELECT t.*, u.full_name as member_name 
    FROM transactions t 
    JOIN users u ON t.user_id = u.id 
    WHERE t.id = ?
  `).get(txId);

  res.json({
    message: 'Transaction successfully updated.',
    transaction: updatedTx
  });
});

// DELETE /api/transactions/:id - Host only: Delete a transaction
router.delete('/:id', verifyToken, requireHost, (req, res) => {
  const txId = parseInt(req.params.id, 10);
  const existing = db.prepare(`
    SELECT t.id, t.amount, t.type, u.full_name as member_name 
    FROM transactions t 
    JOIN users u ON t.user_id = u.id 
    WHERE t.id = ?
  `).get(txId);

  if (!existing) {
    return res.status(404).json({ error: 'Transaction record not found.' });
  }

  db.prepare('DELETE FROM transactions WHERE id = ?').run(txId);

  res.json({
    message: `Deleted ${existing.type.replace('_', ' ')} record of ₹${existing.amount.toFixed(2)} for ${existing.member_name}.`
  });
});

module.exports = router;
