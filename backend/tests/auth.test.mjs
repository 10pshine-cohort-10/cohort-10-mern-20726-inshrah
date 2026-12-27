
import './test-bootstrap.cjs';
import { createRequire } from 'node:module';
import { expect } from 'chai';
import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/database.js';

const require = createRequire(import.meta.url);
const jwt = require('jsonwebtoken');

describe('Authentication API Tests', function () {
  const testEmail = `auth-test-${Date.now()}@example.com`;
  const testPassword = 'Test12345';
  let token;

  after(async function () {
    await pool.query(
      'DELETE FROM users WHERE email = $1',
      [testEmail]
    );
  });

  // SIGNUP TESTS

  describe('POST /api/auth/signup', function () {
    it('should reject null and array request bodies', async function () {
      for (const body of [null, []]) {
        const response = await request(app)
          .post('/api/auth/signup')
          .send(body);

        expect(response.status).to.equal(400);
        expect(response.body.success).to.equal(false);
      }
    });

    it('should register a new user', async function () {
      const maximumLengthName = 'N'.repeat(100);
      const response = await request(app)
        .post('/api/auth/signup')
        .send({
          name: maximumLengthName,
          email: testEmail,
          password: testPassword,
        });

      expect(response.status).to.equal(201);
      expect(response.body.success).to.equal(true);
      expect(response.body.user.name).to.equal(maximumLengthName);
      expect(response.body.user.email).to.equal(testEmail);
      expect(response.body.token).to.be.a('string');

      token = response.body.token;
    });

    it('should reject empty, whitespace-only, and overlong names', async function () {
      const invalidNames = [
        '',
        ' \t\n ',
        'N'.repeat(101),
      ];

      for (const [index, name] of invalidNames.entries()) {
        const response = await request(app)
          .post('/api/auth/signup')
          .send({
            name,
            email: `invalid-name-${index}-${Date.now()}@example.com`,
            password: testPassword,
          });

        expect(response.status).to.equal(400);
        expect(response.body.success).to.equal(false);
      }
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

    it('should preserve the previous dotted-domain email boundary behavior', async function () {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'a@..a',
          password: testPassword,
        });

      expect(response.status).to.equal(401);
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
    it('should reject null and array request bodies', async function () {
      for (const body of [null, []]) {
        const response = await request(app)
          .post('/api/auth/login')
          .send(body);

        expect(response.status).to.equal(400);
        expect(response.body.success).to.equal(false);
      }
    });

    it('should preserve email boundaries and reject maliciously long invalid emails', async function () {
      const boundaryResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'a@b.c',
          password: testPassword,
        });

      expect(boundaryResponse.status).to.equal(401);

      const longResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'x'.repeat(100000),
          password: testPassword,
        });

      expect(longResponse.status).to.equal(400);
      expect(longResponse.body.success).to.equal(false);
    });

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
      const profileUpdateResponse = await request(app)
        .patch('/api/users/profile')
        .send({ name: 'No Token' });
      const passwordUpdateResponse = await request(app)
        .patch('/api/users/password')
        .send({
          currentPassword: testPassword,
          newPassword: 'NewPassword123',
          confirmNewPassword: 'NewPassword123',
        });

      expect(response.status).to.equal(401);
      expect(response.body.success).to.equal(false);
      expect(profileUpdateResponse.status).to.equal(401);
      expect(passwordUpdateResponse.status).to.equal(401);
    });

    it('should reject an invalid token', async function () {
      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).to.equal(401);
    });

    it('should reject legacy tokens without a token version claim', async function () {
      const userResult = await pool.query(
        'SELECT id, email FROM users WHERE email = $1',
        [testEmail],
      );
      const user = userResult.rows[0];
      const legacyToken = jwt.sign(
        { id: user.id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1h' },
      );

      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${legacyToken}`);

      expect(response.status).to.equal(401);
    });
  });

  describe('PATCH /api/users/profile', function () {
    it('should update only the authenticated user name and return a safe profile', async function () {
      const originalUserResult = await pool.query(
        'SELECT id, email, password_hash, token_version FROM users WHERE email = $1',
        [testEmail],
      );
      const originalUser = originalUserResult.rows[0];

      const response = await request(app)
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: '  Updated Test User  ',
          id: originalUser.id + 100,
          user_id: originalUser.id + 100,
          email: 'changed@example.com',
          password_hash: 'not-a-real-password-hash',
          token_version: 99,
        });

      expect(response.status).to.equal(200);
      expect(response.body.user.id).to.equal(originalUser.id);
      expect(response.body.user.name).to.equal('Updated Test User');
      expect(response.body.user.email).to.equal(testEmail);
      expect(response.body.user).not.to.have.property('password_hash');
      expect(response.body.user).not.to.have.property('token_version');

      const updatedUserResult = await pool.query(
        'SELECT id, email, password_hash, token_version FROM users WHERE email = $1',
        [testEmail],
      );
      expect(updatedUserResult.rows[0].id).to.equal(originalUser.id);
      expect(updatedUserResult.rows[0].email).to.equal(originalUser.email);
      expect(updatedUserResult.rows[0].password_hash).to.equal(originalUser.password_hash);
      expect(updatedUserResult.rows[0].token_version).to.equal(originalUser.token_version);
    });

    it('should reject missing and invalid profile names', async function () {
      const invalidBodies = [
        {},
        { name: null },
        { name: 123 },
        { name: '   ' },
        { name: 'x'.repeat(101) },
      ];

      for (const body of invalidBodies) {
        const response = await request(app)
          .patch('/api/users/profile')
          .set('Authorization', `Bearer ${token}`)
          .send(body);

        expect(response.status).to.equal(400);
        expect(response.body.success).to.equal(false);
      }
    });
  });

  describe('PATCH /api/users/password', function () {
    it('should reject missing password fields', async function () {
      const response = await request(app)
        .patch('/api/users/password')
        .set('Authorization', `Bearer ${token}`)
        .send({ currentPassword: testPassword });

      expect(response.status).to.equal(400);
      expect(response.body.success).to.equal(false);
    });

    it('should reject an incorrect current password', async function () {
      const response = await request(app)
        .patch('/api/users/password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          currentPassword: 'IncorrectPassword123',
          newPassword: 'NewPassword123',
          confirmNewPassword: 'NewPassword123',
        });

      expect(response.status).to.equal(401);
    });

    it('should reject a password confirmation mismatch', async function () {
      const response = await request(app)
        .patch('/api/users/password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          currentPassword: testPassword,
          newPassword: 'NewPassword123',
          confirmNewPassword: 'DifferentPassword123',
        });

      expect(response.status).to.equal(400);
    });

    it('should reject a new password shorter than the signup minimum', async function () {
      const response = await request(app)
        .patch('/api/users/password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          currentPassword: testPassword,
          newPassword: 'short',
          confirmNewPassword: 'short',
        });

      expect(response.status).to.equal(400);
    });

    it('should change password, invalidate the old token, and allow login with the new password', async function () {
      this.timeout(10000);
      const oldToken = token;
      const beforeChangeResult = await pool.query(
        'SELECT token_version FROM users WHERE email = $1',
        [testEmail],
      );
      const newPassword = 'NewTestPassword123';
      const response = await request(app)
        .patch('/api/users/password')
        .set('Authorization', `Bearer ${oldToken}`)
        .send({
          currentPassword: testPassword,
          newPassword,
          confirmNewPassword: newPassword,
        });

      expect(response.status).to.equal(200);
      expect(response.body.success).to.equal(true);
      expect(response.body).not.to.have.property('password_hash');
      const afterChangeResult = await pool.query(
        'SELECT token_version FROM users WHERE email = $1',
        [testEmail],
      );
      expect(afterChangeResult.rows[0].token_version)
        .to.equal(beforeChangeResult.rows[0].token_version + 1);

      const oldTokenResponse = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${oldToken}`);
      expect(oldTokenResponse.status).to.equal(401);

      const oldPasswordLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: testEmail, password: testPassword });
      expect(oldPasswordLogin.status).to.equal(401);

      const newPasswordLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: testEmail, password: newPassword });
      expect(newPasswordLogin.status).to.equal(200);
      expect(newPasswordLogin.body.token).to.be.a('string');
      token = newPasswordLogin.body.token;

      const newTokenResponse = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`);
      expect(newTokenResponse.status).to.equal(200);
    });
  });
});
