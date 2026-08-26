const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { verifyToken, requireHost, requireSelfOrHost } = require('../middleware/auth');

// GET /api/members - List all members with balance calculations
router.get('/', verifyToken, (req, res) => {
  // Query members with aggregated savings and withdrawals
  const membersQuery = `
    SELECT 
      u.id, 
      u.full_name, 
      u.username, 
      u.role, 
      u.relationship, 
      u.phone, 
      u.monthly_target, 
      u.joined_date,
      u.created_at,
      COALESCE(SUM(CASE WHEN t.type IN ('deposit', 'monthly_savings') THEN t.amount ELSE 0 END), 0) as total_deposited,
      COALESCE(SUM(CASE WHEN t.type = 'withdrawal' THEN t.amount ELSE 0 END), 0) as total_withdrawn,
      COALESCE(SUM(CASE WHEN t.type IN ('deposit', 'monthly_savings') THEN t.amount ELSE -t.amount END), 0) as net_balance,
      COUNT(t.id) as total_transactions,
      MAX(t.date) as last_transaction_date
    FROM users u
    LEFT JOIN transactions t ON u.id = t.user_id
    GROUP BY u.id
    ORDER BY u.role DESC, u.full_name ASC
  `;

  const members = db.prepare(membersQuery).all();

  // Format decimals and calculations
  const formatted = members.map(m => ({
    ...m,
    total_deposited: Number(m.total_deposited.toFixed(2)),
    total_withdrawn: Number(m.total_withdrawn.toFixed(2)),
    net_balance: Number(m.net_balance.toFixed(2)),
    monthly_target: Number(m.monthly_target.toFixed(2)),
    target_progress_pct: m.monthly_target > 0 
      ? Math.min(100, Math.round((m.net_balance / (m.monthly_target * 6)) * 100))
      : 100
  }));

  res.json({ members: formatted });
});

// GET /api/members/:id - Get single member details and stats
router.get('/:id', verifyToken, requireSelfOrHost, (req, res) => {
  const memberId = parseInt(req.params.id, 10);
  const member = db.prepare(`
    SELECT 
      u.id, 
      u.full_name, 
      u.username, 
      u.role, 
      u.relationship, 
      u.phone, 
      u.monthly_target, 
      u.joined_date,
      u.created_at,
      COALESCE(SUM(CASE WHEN t.type IN ('deposit', 'monthly_savings') THEN t.amount ELSE 0 END), 0) as total_deposited,
      COALESCE(SUM(CASE WHEN t.type = 'withdrawal' THEN t.amount ELSE 0 END), 0) as total_withdrawn,
      COALESCE(SUM(CASE WHEN t.type IN ('deposit', 'monthly_savings') THEN t.amount ELSE -t.amount END), 0) as net_balance,
      COUNT(t.id) as total_transactions,
      MAX(t.date) as last_transaction_date
    FROM users u
    LEFT JOIN transactions t ON u.id = t.user_id
    WHERE u.id = ?
    GROUP BY u.id
  `).get(memberId);

  if (!member) {
    return res.status(404).json({ error: 'Family member not found.' });
  }

  res.json({
    member: {
      ...member,
      total_deposited: Number(member.total_deposited.toFixed(2)),
      total_withdrawn: Number(member.total_withdrawn.toFixed(2)),
      net_balance: Number(member.net_balance.toFixed(2))
    }
  });
});

// POST /api/members - Host only: Add new family member
router.post('/', verifyToken, requireHost, (req, res) => {
  const { 
    full_name, 
    username, 
    password, 
    role = 'member', 
    relationship = 'Family Member', 
    phone = '', 
    monthly_target = 100.0,
    joined_date = new Date().toISOString().split('T')[0]
  } = req.body;

  if (!full_name || !username || !password) {
    return res.status(400).json({ error: 'Full Name, Username, and Password are required.' });
  }

  const cleanUsername = username.trim().toLowerCase();
  const cleanFullName = full_name.trim();

  // Check if username already exists
  const existing = db.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE').get(cleanUsername);
  if (existing) {
    return res.status(400).json({ error: `Username "${cleanUsername}" is already taken. Please choose another.` });
  }

  const passwordHash = bcrypt.hashSync(password, 10);

  const insert = db.prepare(`
    INSERT INTO users (full_name, username, password_hash, role, relationship, phone, monthly_target, joined_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = insert.run(
    cleanFullName,
    cleanUsername,
    passwordHash,
    role === 'host' ? 'host' : 'member',
    relationship.trim(),
    phone.trim(),
    Number(monthly_target) || 100.0,
    joined_date
  );

  const newMember = db.prepare(`
    SELECT id, full_name, username, role, relationship, phone, monthly_target, joined_date, created_at
    FROM users WHERE id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json({
    message: `Family member "${cleanFullName}" added successfully!`,
    member: newMember
  });
});

// PUT /api/members/:id - Host only: Edit family member details
router.put('/:id', verifyToken, requireHost, (req, res) => {
  const memberId = parseInt(req.params.id, 10);
  const { 
    full_name, 
    username, 
    password, 
    role, 
    relationship, 
    phone, 
    monthly_target, 
    joined_date 
  } = req.body;

  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(memberId);
  if (!existing) {
    return res.status(404).json({ error: 'Family member not found.' });
  }

  // Prevent demoting the last host
  if (existing.role === 'host' && role === 'member') {
    const hostCount = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'host'").get().count;
    if (hostCount <= 1) {
      return res.status(400).json({ error: 'Cannot demote the only Host in the group.' });
    }
  }

  // Check username uniqueness if changed
  if (username && username.trim().toLowerCase() !== existing.username.toLowerCase()) {
    const usernameTaken = db.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE AND id != ?').get(username.trim().toLowerCase(), memberId);
    if (usernameTaken) {
      return res.status(400).json({ error: `Username "${username}" is already in use.` });
    }
  }

  const updatedFullName = full_name ? full_name.trim() : existing.full_name;
  const updatedUsername = username ? username.trim().toLowerCase() : existing.username;
  const updatedRole = role || existing.role;
  const updatedRelationship = relationship !== undefined ? relationship.trim() : existing.relationship;
  const updatedPhone = phone !== undefined ? phone.trim() : existing.phone;
  const updatedTarget = monthly_target !== undefined ? Number(monthly_target) : existing.monthly_target;
  const updatedJoinedDate = joined_date || existing.joined_date;

  let updatedHash = existing.password_hash;
  if (password && password.trim().length > 0) {
    updatedHash = bcrypt.hashSync(password, 10);
  }

  db.prepare(`
    UPDATE users 
    SET full_name = ?, username = ?, password_hash = ?, role = ?, relationship = ?, phone = ?, monthly_target = ?, joined_date = ?
    WHERE id = ?
  `).run(
    updatedFullName,
    updatedUsername,
    updatedHash,
    updatedRole,
    updatedRelationship,
    updatedPhone,
    updatedTarget,
    updatedJoinedDate,
    memberId
  );

  const updatedMember = db.prepare(`
    SELECT id, full_name, username, role, relationship, phone, monthly_target, joined_date
    FROM users WHERE id = ?
  `).get(memberId);

  res.json({
    message: 'Member details updated successfully.',
    member: updatedMember
  });
});

// DELETE /api/members/:id - Host only: Delete family member
router.delete('/:id', verifyToken, requireHost, (req, res) => {
  const memberId = parseInt(req.params.id, 10);

  if (memberId === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own Host account while logged in.' });
  }

  const existing = db.prepare('SELECT full_name, role FROM users WHERE id = ?').get(memberId);
  if (!existing) {
    return res.status(404).json({ error: 'Family member not found.' });
  }

  // Delete member (transactions cascade via foreign key)
  db.prepare('DELETE FROM users WHERE id = ?').run(memberId);

  res.json({ message: `Family member "${existing.full_name}" and their associated records have been removed.` });
});

module.exports = router;
