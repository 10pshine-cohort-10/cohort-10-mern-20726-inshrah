
import 'dotenv/config';
import { expect } from 'chai';
import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/database.js';

describe('Notes API Tests', function () {
  let token;
  let secondUserToken;
  let noteId;
  let secondUserNoteId;
  let testEmail;
  let secondTestEmail;

  before(async function () {
    testEmail = `notes-test-${Date.now()}@example.com`;
    secondTestEmail = `notes-test-second-${Date.now()}@example.com`;

    const firstSignup = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Notes Test User',
        email: testEmail,
        password: 'TestPassword123',
      });

    expect(firstSignup.status).to.equal(201);
    token = firstSignup.body.token;

    const secondSignup = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Second Notes User',
        email: secondTestEmail,
        password: 'TestPassword123',
      });

    expect(secondSignup.status).to.equal(201);
    secondUserToken = secondSignup.body.token;
  });

  it('should create a note', async function () {
    const response = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Automated Test Note',
        content: 'Testing note creation.',
      });

    expect(response.status).to.equal(201);
    expect(response.body.success).to.equal(true);
    expect(response.body.note.title).to.equal('Automated Test Note');

    noteId = response.body.note.id;
  });

  it('should get all notes of the logged-in user', async function () {
    const response = await request(app)
      .get('/api/notes')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).to.equal(200);
    expect(response.body.success).to.equal(true);
    expect(response.body.notes).to.be.an('array');
    expect(response.body.notes.some((note) => note.id === noteId)).to.equal(true);
  });

  it('should get a single note by ID', async function () {
    const response = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).to.equal(200);
    expect(response.body.note.id).to.equal(noteId);
  });

  it('should update a note', async function () {
    const response = await request(app)
      .put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated Automated Note',
        content: 'Testing note update.',
      });

    expect(response.status).to.equal(200);
    expect(response.body.note.title).to.equal('Updated Automated Note');
    expect(response.body.note.content).to.equal('Testing note update.');
  });

  it('should reject a note with an empty title', async function () {
    const response = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: '   ',
        content: 'Invalid note.',
      });

    expect(response.status).to.equal(400);
  });

  it('should reject requests without an authentication token', async function () {
    const response = await request(app).get('/api/notes');

    expect(response.status).to.equal(401);
  });

  it('should reject an invalid note ID', async function () {
    const response = await request(app)
      .get('/api/notes/abc')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).to.equal(400);
  });

  it('should prevent users from accessing another user’s notes', async function () {
    const createResponse = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${secondUserToken}`)
      .send({
        title: 'Private Note',
        content: 'This belongs to another user.',
      });

    expect(createResponse.status).to.equal(201);
    secondUserNoteId = createResponse.body.note.id;

    const response = await request(app)
      .get(`/api/notes/${secondUserNoteId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).to.equal(404);
  });

  it('should delete a note', async function () {
    const response = await request(app)
      .delete(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).to.equal(200);
    expect(response.body.success).to.equal(true);
  });

  it('should return 404 when accessing a deleted note', async function () {
    const response = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).to.equal(404);
  });

  after(async function () {
    if (testEmail && secondTestEmail) {
      await pool.query(
        'DELETE FROM users WHERE email = ANY($1)',
        [[testEmail, secondTestEmail]]
      );
    }
  });
});
