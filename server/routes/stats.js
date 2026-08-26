const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken } = require('../middleware/auth');

// GET /api/stats/group-summary
// Returns group-wide treasury totals and metrics (accessible to both host & members)
router.get('/group-summary', verifyToken, (req, res) => {
  const totals = db.prepare(`
    SELECT 
      COALESCE(SUM(CASE WHEN type IN ('deposit', 'monthly_savings') THEN amount ELSE 0 END), 0) as total_savings,
      COALESCE(SUM(CASE WHEN type = 'deposit' THEN amount ELSE 0 END), 0) as extra_deposits,
      COALESCE(SUM(CASE WHEN type = 'monthly_savings' THEN amount ELSE 0 END), 0) as monthly_pool_savings,
      COALESCE(SUM(CASE WHEN type = 'withdrawal' THEN amount ELSE 0 END), 0) as total_withdrawals,
      COALESCE(SUM(CASE WHEN type IN ('deposit', 'monthly_savings') THEN amount ELSE -amount END), 0) as net_treasury,
      COUNT(id) as total_transactions
    FROM transactions
  `).get();

  const userStats = db.prepare(`
    SELECT 
      COUNT(id) as total_members,
      COALESCE(SUM(monthly_target), 0) as monthly_group_target
    FROM users
    WHERE role = 'member'
  `).get();

  // Current month collected savings
  const now = new Date();
  const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  
  const currentMonthStats = db.prepare(`
    SELECT 
      COALESCE(SUM(CASE WHEN type IN ('deposit', 'monthly_savings') THEN amount ELSE 0 END), 0) as current_month_savings,
      COALESCE(SUM(CASE WHEN type = 'withdrawal' THEN amount ELSE 0 END), 0) as current_month_withdrawals
    FROM transactions
    WHERE strftime('%Y-%m', date) = ?
  `).get(currentYearMonth);

  res.json({
    summary: {
      net_treasury: Number(totals.net_treasury.toFixed(2)),
      total_savings: Number(totals.total_savings.toFixed(2)),
      total_withdrawals: Number(totals.total_withdrawals.toFixed(2)),
      extra_deposits: Number(totals.extra_deposits.toFixed(2)),
      monthly_pool_savings: Number(totals.monthly_pool_savings.toFixed(2)),
      total_transactions: totals.total_transactions,
      active_members_count: userStats.total_members,
      monthly_group_target: Number(userStats.monthly_group_target.toFixed(2)),
      current_month_collected: Number(currentMonthStats.current_month_savings.toFixed(2)),
      current_month_withdrawn: Number(currentMonthStats.current_month_withdrawals.toFixed(2))
    }
  });
});

// GET /api/stats/monthly-trends
// Group monthly breakdown of savings vs withdrawals
router.get('/monthly-trends', verifyToken, (req, res) => {
  const trends = db.prepare(`
    SELECT 
      strftime('%Y-%m', date) as month,
      COALESCE(SUM(CASE WHEN type IN ('deposit', 'monthly_savings') THEN amount ELSE 0 END), 0) as savings,
      COALESCE(SUM(CASE WHEN type = 'withdrawal' THEN amount ELSE 0 END), 0) as withdrawals,
      COALESCE(SUM(CASE WHEN type IN ('deposit', 'monthly_savings') THEN amount ELSE -amount END), 0) as net
    FROM transactions
    GROUP BY strftime('%Y-%m', date)
    ORDER BY month ASC
  `).all();

  res.json({
    trends: trends.map(t => ({
      month: t.month,
      savings: Number(t.savings.toFixed(2)),
      withdrawals: Number(t.withdrawals.toFixed(2)),
      net: Number(t.net.toFixed(2))
    }))
  });
});

// GET /api/stats/my-summary
// Personal summary for the currently logged in user
router.get('/my-summary', verifyToken, (req, res) => {
  const userId = req.user.id;

  const myTotals = db.prepare(`
    SELECT 
      COALESCE(SUM(CASE WHEN type IN ('deposit', 'monthly_savings') THEN amount ELSE 0 END), 0) as total_saved,
      COALESCE(SUM(CASE WHEN type = 'withdrawal' THEN amount ELSE 0 END), 0) as total_withdrawn,
      COALESCE(SUM(CASE WHEN type IN ('deposit', 'monthly_savings') THEN amount ELSE -amount END), 0) as net_balance,
      COUNT(id) as transaction_count,
      MAX(date) as last_activity_date
    FROM transactions
    WHERE user_id = ?
  `).get(userId);

  const myUser = db.prepare('SELECT monthly_target, joined_date, relationship FROM users WHERE id = ?').get(userId);

  const monthlyTarget = myUser ? myUser.monthly_target : 100.0;
  const netBalance = Number(myTotals.net_balance.toFixed(2));
  const totalSaved = Number(myTotals.total_saved.toFixed(2));
  const totalWithdrawn = Number(myTotals.total_withdrawn.toFixed(2));

  // Goal progress based on 6-month target
  const targetForHalfYear = (monthlyTarget || 100) * 6;
  const progressPct = Math.min(100, Math.round((netBalance / (targetForHalfYear || 1)) * 100));

  res.json({
    personal: {
      user_id: userId,
      full_name: req.user.full_name,
      relationship: req.user.relationship,
      monthly_target: monthlyTarget,
      total_saved: totalSaved,
      total_withdrawn: totalWithdrawn,
      net_balance: netBalance,
      transaction_count: myTotals.transaction_count,
      last_activity_date: myTotals.last_activity_date,
      progress_pct: progressPct,
      half_year_target: targetForHalfYear
    }
  });
});

module.exports = router;
