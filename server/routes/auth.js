const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET, verifyToken } = require('../middleware/auth');

// POST /api/auth/login
// Strictly Username / Full Name and Password (NO EMAIL)
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username/Name and Password are required.' });
  }

  const cleanIdentifier = username.trim();

  // Search by username or full name (case insensitive)
  const user = db.prepare(`
    SELECT * FROM users 
    WHERE username = ? COLLATE NOCASE OR full_name = ? COLLATE NOCASE
  `).get(cleanIdentifier, cleanIdentifier);

  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const isPasswordValid = bcrypt.compareSync(password, user.password_hash);
  if (!isPasswordValid) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  const safeUser = {
    id: user.id,
    full_name: user.full_name,
    username: user.username,
    role: user.role,
    relationship: user.relationship,
    phone: user.phone,
    monthly_target: user.monthly_target,
    joined_date: user.joined_date
  };

  return res.json({
    message: 'Login successful',
    token,
    user: safeUser
  });
});

// GET /api/auth/me
router.get('/me', verifyToken, (req, res) => {
  res.json({ user: req.user });
});

// GET /api/auth/demo-users (helpful for fast pair-programming testing)
router.get('/demo-users', (req, res) => {
  const users = db.prepare(`
    SELECT id, full_name, username, role, relationship 
    FROM users 
    ORDER BY role DESC, full_name ASC
  `).all();
  res.json({ demoUsers: users });
});

// POST /api/auth/change-password
router.post('/change-password', verifyToken, (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required.' });
  }

  if (newPassword.length < 4) {
    return res.status(400).json({ error: 'New password must be at least 4 characters.' });
  }

  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(currentPassword, user.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }

  const newHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, req.user.id);

  res.json({ message: 'Password successfully updated.' });
});

module.exports = router;
