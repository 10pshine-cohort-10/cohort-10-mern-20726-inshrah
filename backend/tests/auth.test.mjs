
import 'dotenv/config';
import { expect } from 'chai';
import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/database.js';

describe('Authentication API Tests', function () {
  const testEmail = `auth-test-${Date.now()}@example.com`;
  const testPassword = 'Test12345';
  let token;

  after(async function () {
    await pool.query(
      'DELETE FROM users WHERE email = $1',
      [testEmail]
    );

    await pool.end();
  });

  // SIGNUP TESTS

  describe('POST /api/auth/signup', function () {
    it('should register a new user', async function () {
      const response = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'Test User',
          email: testEmail,
          password: testPassword,
        });

      expect(response.status).to.equal(201);
      expect(response.body.success).to.equal(true);
      expect(response.body.user.email).to.equal(testEmail);
      expect(response.body.token).to.be.a('string');

      token = response.body.token;
    });

    it('should reject duplicate email', async function () {
      const response = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'Test User',
          email: testEmail,
          password: testPassword,
        });

      expect(response.status).to.equal(409);
      expect(response.body.success).to.equal(false);
    });

    it('should reject missing fields', async function () {
      const response = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'Test User',
        });

      expect(response.status).to.equal(400);
      expect(response.body.success).to.equal(false);
    });

    it('should reject invalid email', async function () {
      const response = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'Test User',
          email: 'invalid-email',
          password: testPassword,
        });

      expect(response.status).to.equal(400);
    });

    it('should reject short password', async function () {
      const response = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'Test User',
          email: `short-${Date.now()}@example.com`,
          password: '123',
        });

      expect(response.status).to.equal(400);
    });
  });

  // LOGIN TESTS

  describe('POST /api/auth/login', function () {
    it('should log in with correct credentials', async function () {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: testPassword,
        });

      expect(response.status).to.equal(200);
      expect(response.body.success).to.equal(true);
      expect(response.body.message).to.equal('Login successful.');
      expect(response.body.token).to.be.a('string');

      token = response.body.token;
    });

    it('should reject incorrect password', async function () {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: 'WrongPassword123',
        });

      expect(response.status).to.equal(401);
      expect(response.body.success).to.equal(false);
    });

    it('should reject nonexistent email', async function () {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'unknown@example.com',
          password: testPassword,
        });

      expect(response.status).to.equal(401);
    });

    it('should reject missing credentials', async function () {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
        });

      expect(response.status).to.equal(400);
    });
  });

  // AUTHENTICATION MIDDLEWARE TESTS

  describe('GET /api/users/profile', function () {
    it('should allow access with a valid token', async function () {
      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).to.equal(200);
      expect(response.body.success).to.equal(true);
      expect(response.body.user.email).to.equal(testEmail);
    });

    it('should reject requests without a token', async function () {
      const response = await request(app)
        .get('/api/users/profile');

      expect(response.status).to.equal(401);
      expect(response.body.success).to.equal(false);
    });

    it('should reject an invalid token', async function () {
      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).to.equal(401);
    });
  });
});
