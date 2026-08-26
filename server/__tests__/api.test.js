const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../index');
const seedDatabase = require('../seed');

describe('Family Savings API Test Suite', () => {
  let hostToken = '';
  let memberToken = '';
  let memberId = null;
  let testTxId = null;
  let newMemberId = null;

  before(() => {
    seedDatabase();
  });

  describe('1. Authentication Tests (Username & Password)', () => {
    it('should reject login with missing credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: '', password: '' });
      
      assert.strictEqual(res.status, 400);
      assert.match(res.body.error, /required/i);
    });

    it('should reject login with wrong password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'admin', password: 'wrongpassword' });
      
      assert.strictEqual(res.status, 401);
      assert.match(res.body.error, /invalid/i);
    });

    it('should successfully log in Host using username and password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'admin', password: 'admin123' });
      
      assert.strictEqual(res.status, 200);
      assert.ok(res.body.token);
      assert.strictEqual(res.body.user.role, 'host');
      assert.strictEqual(res.body.user.username, 'admin');
      hostToken = res.body.token;
    });

    it('should successfully log in Member using username and password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'sarah', password: 'member123' });
      
      assert.strictEqual(res.status, 200);
      assert.ok(res.body.token);
      assert.strictEqual(res.body.user.role, 'member');
      assert.strictEqual(res.body.user.username, 'sarah');
      memberToken = res.body.token;
      memberId = res.body.user.id;
    });

    it('should allow login with Full Name (case insensitive)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'Sarah Miller', password: 'member123' });
      
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.user.username, 'sarah');
    });

    it('should return current user profile on /api/auth/me', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${memberToken}`);
      
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.user.username, 'sarah');
      assert.strictEqual(res.body.user.role, 'member');
    });
  });

  describe('2. Role-Based Access Control (RBAC) Locks', () => {
    it('should reject unauthenticated access to members list', async () => {
      const res = await request(app).get('/api/members');
      assert.strictEqual(res.status, 401);
    });

    it('should prevent regular member from adding a new transaction (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          user_id: memberId,
          date: '2024-06-01',
          amount: 50.0,
          type: 'deposit',
          notes: 'Unauthorized test entry'
        });
      
      assert.strictEqual(res.status, 403);
      assert.match(res.body.error, /Host.*privileges/i);
    });

    it('should prevent regular member from creating new family member (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/members')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          full_name: 'Hacker Member',
          username: 'hacker',
          password: 'pass'
        });
      
      assert.strictEqual(res.status, 403);
    });

    it('should ensure member query strictly returns only their own transactions', async () => {
      const res = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${memberToken}`);
      
      assert.strictEqual(res.status, 200);
      assert.ok(Array.isArray(res.body.transactions));
      for (const tx of res.body.transactions) {
        assert.strictEqual(tx.user_id, memberId, 'Member should not see others transactions');
      }
    });
  });

  describe('3. Host Management & CRUD Operations', () => {
    it('should allow Host to create a new transaction entry', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${hostToken}`)
        .send({
          user_id: memberId,
          date: '2024-07-01',
          amount: 150.0,
          type: 'deposit',
          notes: 'July bonus savings deposit',
          category: 'Monthly Pool'
        });
      
      assert.strictEqual(res.status, 201);
      assert.ok(res.body.transaction);
      assert.strictEqual(res.body.transaction.amount, 150.0);
      testTxId = res.body.transaction.id;
    });

    it('should allow Host to update a transaction', async () => {
      const res = await request(app)
        .put(`/api/transactions/${testTxId}`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({
          amount: 175.0,
          notes: 'Updated July bonus deposit'
        });
      
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.transaction.amount, 175.0);
      assert.strictEqual(res.body.transaction.notes, 'Updated July bonus deposit');
    });

    it('should allow Host to delete a transaction', async () => {
      const res = await request(app)
        .delete(`/api/transactions/${testTxId}`)
        .set('Authorization', `Bearer ${hostToken}`);
      
      assert.strictEqual(res.status, 200);
      assert.match(res.body.message, /deleted/i);
    });

    it('should allow Host to add a new family member', async () => {
      const res = await request(app)
        .post('/api/members')
        .set('Authorization', `Bearer ${hostToken}`)
        .send({
          full_name: 'Uncle Thomas',
          username: 'thomas',
          password: 'member123',
          role: 'member',
          relationship: 'Uncle',
          phone: '+1 (555) 999-0000',
          monthly_target: 100.0,
          joined_date: '2024-07-01'
        });
      
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.member.username, 'thomas');
      newMemberId = res.body.member.id;
    });

    it('should allow Host to update a family member', async () => {
      const res = await request(app)
        .put(`/api/members/${newMemberId}`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({
          relationship: 'Senior Uncle',
          monthly_target: 125.0
        });
      
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.member.relationship, 'Senior Uncle');
      assert.strictEqual(res.body.member.monthly_target, 125.0);
    });

    it('should allow Host to delete a family member', async () => {
      const res = await request(app)
        .delete(`/api/members/${newMemberId}`)
        .set('Authorization', `Bearer ${hostToken}`);
      
      assert.strictEqual(res.status, 200);
      assert.match(res.body.message, /removed/i);
    });
  });

  describe('4. Dashboard Stats & Analytics', () => {
    it('should return group treasury summary for all members', async () => {
      const res = await request(app)
        .get('/api/stats/group-summary')
        .set('Authorization', `Bearer ${memberToken}`);
      
      assert.strictEqual(res.status, 200);
      assert.ok(res.body.summary);
      assert.ok(res.body.summary.net_treasury > 0);
      assert.ok(res.body.summary.active_members_count > 0);
    });

    it('should return monthly savings trends', async () => {
      const res = await request(app)
        .get('/api/stats/monthly-trends')
        .set('Authorization', `Bearer ${hostToken}`);
      
      assert.strictEqual(res.status, 200);
      assert.ok(Array.isArray(res.body.trends));
      assert.ok(res.body.trends.length > 0);
    });

    it('should return personal savings summary for logged-in member', async () => {
      const res = await request(app)
        .get('/api/stats/my-summary')
        .set('Authorization', `Bearer ${memberToken}`);
      
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.personal.user_id, memberId);
      assert.ok(res.body.personal.total_saved > 0);
      assert.ok(res.body.personal.net_balance > 0);
    });
  });
});
