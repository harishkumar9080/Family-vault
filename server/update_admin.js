const db = require('./db');

const newName = 'Marimuthupandi .M';

const res = db.prepare("UPDATE users SET full_name = ? WHERE role = 'host' OR username = 'admin'").run(newName);
console.log('✅ Admin name updated. Rows modified:', res.changes);

const adminUser = db.prepare("SELECT id, full_name, username, role, relationship FROM users WHERE role = 'host'").get();
console.log('👑 Admin user record:', adminUser);
