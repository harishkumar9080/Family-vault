const db = require('./db');
const bcrypt = require('bcryptjs');

function clearMembers() {
  console.log('🧹 Clearing all transactions and members from the database...');

  // Delete all transactions
  db.exec('DELETE FROM transactions;');

  // Delete all regular members
  db.exec("DELETE FROM users WHERE role = 'member';");

  // Verify or update host
  let host = db.prepare("SELECT * FROM users WHERE role = 'host'").get();
  if (!host) {
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare(`
      INSERT INTO users (full_name, username, password_hash, role, relationship, phone, monthly_target, joined_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'Marimuthupandi .M',
      'admin',
      hash,
      'host',
      'Group Host / Elder',
      '',
      100.0,
      new Date().toISOString().split('T')[0]
    );
    host = db.prepare("SELECT * FROM users WHERE role = 'host'").get();
  }

  const users = db.prepare('SELECT id, full_name, username, role, relationship FROM users').all();
  const txCount = db.prepare('SELECT COUNT(*) as count FROM transactions').get().count;

  console.log('✅ Database cleared successfully!');
  console.log('👥 Remaining active users:', users);
  console.log('📊 Active transactions in ledger:', txCount);
}

if (require.main === module) {
  clearMembers();
}

module.exports = clearMembers;
