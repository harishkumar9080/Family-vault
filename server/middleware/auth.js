const jwt = require('jsonwebtoken');
const db = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'family-savings-secret-key-2024';

function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.query && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT id, full_name, username, role, relationship, phone, monthly_target, joined_date FROM users WHERE id = ?').get(decoded.id);
    
    if (!user) {
      return res.status(401).json({ error: 'User account no longer exists.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
  }
}

// Middleware: Strictly Host/Admin role
function requireHost(req, res, next) {
  if (!req.user || req.user.role !== 'host') {
    return res.status(403).json({ 
      error: 'Access Denied: Host (Admin) privileges are required to perform this action.' 
    });
  }
  next();
}

// Middleware: Host or the specific Member themself
function requireSelfOrHost(req, res, next) {
  const targetId = parseInt(req.params.id || req.params.userId, 10);
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  
  if (req.user.role === 'host' || req.user.id === targetId) {
    return next();
  }

  return res.status(403).json({ 
    error: 'Access Denied: You do not have permission to view or modify this member data.' 
  });
}

module.exports = {
  JWT_SECRET,
  verifyToken,
  requireHost,
  requireSelfOrHost
};
