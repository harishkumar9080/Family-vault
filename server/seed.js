const bcrypt = require('bcryptjs');
const db = require('./db');

function seedDatabase() {
  console.log('🌱 Starting database seeding for Family Self-Help & Savings Group...');

  // Clear existing records to ensure clean state
  db.exec(`
    DELETE FROM transactions;
    DELETE FROM users;
    DELETE FROM sqlite_sequence WHERE name IN ('users', 'transactions');
  `);

  const passwordHashAdmin = bcrypt.hashSync('admin123', 10);
  const passwordHashMember = bcrypt.hashSync('member123', 10);

  const insertUser = db.prepare(`
    INSERT INTO users (full_name, username, password_hash, role, relationship, phone, monthly_target, joined_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Insert Host (Admin)
  const hostResult = insertUser.run(
    'Marimuthupandi .M',
    'admin',
    passwordHashAdmin,
    'host',
    'Family Host / Elder',
    '+1 (555) 100-2000',
    250.0,
    '2024-01-01'
  );
  const hostId = hostResult.lastInsertRowid;

  // Insert Family Members
  const members = [
    {
      full_name: 'Sarah Miller',
      username: 'sarah',
      role: 'member',
      relationship: 'Elder Daughter',
      phone: '+1 (555) 234-5678',
      monthly_target: 150.0,
      joined_date: '2024-01-10'
    },
    {
      full_name: 'David Miller',
      username: 'david',
      role: 'member',
      relationship: 'Son',
      phone: '+1 (555) 345-6789',
      monthly_target: 200.0,
      joined_date: '2024-01-15'
    },
    {
      full_name: 'Priya Sharma-Miller',
      username: 'priya',
      role: 'member',
      relationship: 'Daughter-in-law',
      phone: '+1 (555) 456-7890',
      monthly_target: 175.0,
      joined_date: '2024-02-01'
    },
    {
      full_name: 'Alex Miller',
      username: 'alex',
      role: 'member',
      relationship: 'Grandson (Student)',
      phone: '+1 (555) 567-8901',
      monthly_target: 50.0,
      joined_date: '2024-02-15'
    },
    {
      full_name: 'Emily Watson',
      username: 'emily',
      role: 'member',
      relationship: 'Aunt / Sister',
      phone: '+1 (555) 678-9012',
      monthly_target: 120.0,
      joined_date: '2024-03-01'
    }
  ];

  const memberIdMap = {};
  for (const m of members) {
    const res = insertUser.run(
      m.full_name,
      m.username,
      passwordHashMember,
      m.role,
      m.relationship,
      m.phone,
      m.monthly_target,
      m.joined_date
    );
    memberIdMap[m.username] = res.lastInsertRowid;
  }

  // Insert Transactions
  const insertTx = db.prepare(`
    INSERT INTO transactions (user_id, date, amount, type, notes, category, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleTransactions = [
    // Host contributions
    { user: 'admin', date: '2024-01-05', amount: 250.0, type: 'monthly_savings', notes: 'January family pool contribution', category: 'Monthly Pool' },
    { user: 'admin', date: '2024-02-05', amount: 250.0, type: 'monthly_savings', notes: 'February family pool contribution', category: 'Monthly Pool' },
    { user: 'admin', date: '2024-03-05', amount: 250.0, type: 'monthly_savings', notes: 'March family pool contribution', category: 'Monthly Pool' },
    { user: 'admin', date: '2024-04-05', amount: 500.0, type: 'deposit', notes: 'Annual family festival seed bonus', category: 'Special Fund' },
    { user: 'admin', date: '2024-05-05', amount: 250.0, type: 'monthly_savings', notes: 'May family pool contribution', category: 'Monthly Pool' },
    { user: 'admin', date: '2024-06-05', amount: 250.0, type: 'monthly_savings', notes: 'June family pool contribution', category: 'Monthly Pool' },

    // Sarah's transactions
    { user: 'sarah', date: '2024-01-12', amount: 150.0, type: 'monthly_savings', notes: 'January monthly savings', category: 'Monthly Pool' },
    { user: 'sarah', date: '2024-02-10', amount: 150.0, type: 'monthly_savings', notes: 'February regular savings', category: 'Monthly Pool' },
    { user: 'sarah', date: '2024-03-11', amount: 200.0, type: 'deposit', notes: 'Overtime bonus deposit', category: 'Special Fund' },
    { user: 'sarah', date: '2024-04-14', amount: 150.0, type: 'monthly_savings', notes: 'April regular savings', category: 'Monthly Pool' },
    { user: 'sarah', date: '2024-05-12', amount: 150.0, type: 'monthly_savings', notes: 'May regular savings', category: 'Monthly Pool' },
    { user: 'sarah', date: '2024-05-28', amount: 180.0, type: 'withdrawal', notes: 'Emergency appliance repair aid', category: 'Emergency Aid' },
    { user: 'sarah', date: '2024-06-10', amount: 150.0, type: 'monthly_savings', notes: 'June regular savings', category: 'Monthly Pool' },

    // David's transactions
    { user: 'david', date: '2024-01-18', amount: 200.0, type: 'monthly_savings', notes: 'January regular contribution', category: 'Monthly Pool' },
    { user: 'david', date: '2024-02-15', amount: 200.0, type: 'monthly_savings', notes: 'February regular contribution', category: 'Monthly Pool' },
    { user: 'david', date: '2024-03-02', amount: 350.0, type: 'withdrawal', notes: 'Car transmission repair loan/withdrawal', category: 'Emergency Aid' },
    { user: 'david', date: '2024-03-20', amount: 200.0, type: 'monthly_savings', notes: 'March regular contribution', category: 'Monthly Pool' },
    { user: 'david', date: '2024-04-15', amount: 200.0, type: 'monthly_savings', notes: 'April regular contribution', category: 'Monthly Pool' },
    { user: 'david', date: '2024-05-15', amount: 300.0, type: 'deposit', notes: 'Extra project completion savings', category: 'Special Fund' },
    { user: 'david', date: '2024-06-15', amount: 200.0, type: 'monthly_savings', notes: 'June regular contribution', category: 'Monthly Pool' },

    // Priya's transactions
    { user: 'priya', date: '2024-02-05', amount: 175.0, type: 'monthly_savings', notes: 'February joining deposit', category: 'Monthly Pool' },
    { user: 'priya', date: '2024-03-05', amount: 175.0, type: 'monthly_savings', notes: 'March regular savings', category: 'Monthly Pool' },
    { user: 'priya', date: '2024-04-05', amount: 175.0, type: 'monthly_savings', notes: 'April regular savings', category: 'Monthly Pool' },
    { user: 'priya', date: '2024-05-05', amount: 250.0, type: 'deposit', notes: 'Bake sale community earnings deposit', category: 'Special Fund' },
    { user: 'priya', date: '2024-06-05', amount: 175.0, type: 'monthly_savings', notes: 'June regular savings', category: 'Monthly Pool' },

    // Alex's transactions
    { user: 'alex', date: '2024-02-20', amount: 50.0, type: 'monthly_savings', notes: 'February pocket money savings', category: 'Education & Youth' },
    { user: 'alex', date: '2024-03-20', amount: 50.0, type: 'monthly_savings', notes: 'March pocket money savings', category: 'Education & Youth' },
    { user: 'alex', date: '2024-04-10', amount: 120.0, type: 'withdrawal', notes: 'College semester textbooks purchase', category: 'Education Aid' },
    { user: 'alex', date: '2024-04-25', amount: 50.0, type: 'monthly_savings', notes: 'April pocket money savings', category: 'Education & Youth' },
    { user: 'alex', date: '2024-05-20', amount: 100.0, type: 'deposit', notes: 'Summer tutoring income deposit', category: 'Education & Youth' },
    { user: 'alex', date: '2024-06-20', amount: 50.0, type: 'monthly_savings', notes: 'June pocket money savings', category: 'Education & Youth' },

    // Emily's transactions
    { user: 'emily', date: '2024-03-05', amount: 120.0, type: 'monthly_savings', notes: 'March initial deposit', category: 'Monthly Pool' },
    { user: 'emily', date: '2024-04-05', amount: 120.0, type: 'monthly_savings', notes: 'April regular contribution', category: 'Monthly Pool' },
    { user: 'emily', date: '2024-05-05', amount: 120.0, type: 'monthly_savings', notes: 'May regular contribution', category: 'Monthly Pool' },
    { user: 'emily', date: '2024-06-05', amount: 120.0, type: 'monthly_savings', notes: 'June regular contribution', category: 'Monthly Pool' }
  ];

  for (const tx of sampleTransactions) {
    const targetUserId = tx.user === 'admin' ? hostId : memberIdMap[tx.user];
    insertTx.run(
      targetUserId,
      tx.date,
      tx.amount,
      tx.type,
      tx.notes,
      tx.category,
      hostId
    );
  }

  console.log('✅ Seed completed successfully!');
  console.log(`- Created 1 Host (admin) and ${members.length} Family Members`);
  console.log(`- Created ${sampleTransactions.length} sample transactions`);
  console.log('\nDefault credentials:');
  console.log('  👑 Host:   Username: "admin"   | Password: "admin123"');
  console.log('  👤 Member: Username: "sarah"   | Password: "member123"');
  console.log('  👤 Member: Username: "david"   | Password: "member123"');
  console.log('  👤 Member: Username: "priya"   | Password: "member123"');
}

if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
