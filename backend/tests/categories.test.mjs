import './test-bootstrap.cjs';
import { expect } from 'chai';
import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/database.js';

describe('Categories API Tests', function () {
  let firstToken;
  let secondToken;
  let firstUserId;
  let firstCategoryId;
  let secondCategoryId;
  let firstTestEmail;
  let secondTestEmail;

  before(async function () {
    firstTestEmail = `categories-test-${Date.now()}@example.com`;
    secondTestEmail = `categories-test-second-${Date.now()}@example.com`;

    const firstSignup = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'First Category User',
        email: firstTestEmail,
        password: 'TestPassword123',
      });

    expect(firstSignup.status).to.equal(201);
    firstToken = firstSignup.body.token;
    firstUserId = firstSignup.body.user.id;

    const secondSignup = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Second Category User',
        email: secondTestEmail,
        password: 'TestPassword123',
      });

    expect(secondSignup.status).to.equal(201);
    secondToken = secondSignup.body.token;
  });

  it('should reject unauthenticated category requests', async function () {
    const createResponse = await request(app)
      .post('/api/categories')
      .send({ name: 'Work' });
    const listResponse = await request(app).get('/api/categories');
    const getResponse = await request(app).get('/api/categories/1');
    const updateResponse = await request(app)
      .put('/api/categories/1')
      .send({ name: 'Renamed' });
    const deleteResponse = await request(app).delete('/api/categories/1');

    expect(createResponse.status).to.equal(401);
    expect(listResponse.status).to.equal(401);
    expect(getResponse.status).to.equal(401);
    expect(updateResponse.status).to.equal(401);
    expect(deleteResponse.status).to.equal(401);
  });

  it('should return an empty list for a newly registered user with no categories', async function () {
    const response = await request(app)
      .get('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`);

    expect(response.status).to.equal(200);
    expect(response.body.success).to.equal(true);
    expect(response.body.count).to.equal(0);
    expect(response.body.categories).to.deep.equal([]);
  });

  it('should create and trim a category', async function () {
    const response = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: '  Work  ' });

    expect(response.status).to.equal(201);
    expect(response.body.success).to.equal(true);
    expect(response.body.category.name).to.equal('Work');
    expect(response.body.category).to.include.all.keys(
      'id',
      'user_id',
      'name',
      'created_at',
      'updated_at',
    );
    firstCategoryId = response.body.category.id;
  });

  it('should list only the authenticated user categories', async function () {
    const secondCreate = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${secondToken}`)
      .send({ name: 'Personal' });

    expect(secondCreate.status).to.equal(201);
    secondCategoryId = secondCreate.body.category.id;

    const response = await request(app)
      .get('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`);

    expect(response.status).to.equal(200);
    expect(response.body.categories).to.be.an('array');
    expect(response.body.categories[0]).to.have.property('name').that.is.a('string');
    expect(
      response.body.categories.some(
        (category) => category.id === firstCategoryId,
      ),
    ).to.equal(true);
    expect(
      response.body.categories.some(
        (category) => category.id === secondCategoryId,
      ),
    ).to.equal(false);
  });

  it('should get a category owned by the authenticated user', async function () {
    const response = await request(app)
      .get(`/api/categories/${firstCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`);

    expect(response.status).to.equal(200);
    expect(response.body.category.id).to.equal(firstCategoryId);
  });

  it('should allow the same category name for different users', async function () {
    const response = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${secondToken}`)
      .send({ name: 'work' });

    expect(response.status).to.equal(201);
    expect(response.body.category.name).to.equal('work');
  });

  it('should reject duplicate names case-insensitively', async function () {
    const response = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: '  WORK  ' });

    expect(response.status).to.equal(409);
    expect(response.body.success).to.equal(false);
  });

  it('should reject duplicate names with leading or trailing tabs and newlines', async function () {
    const original = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: 'Whitespace Normalization' });
    expect(original.status).to.equal(201);

    const leadingTab = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: '\tWhitespace Normalization' });
    const trailingNewline = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: 'whitespace normalization\n' });
    const renameTarget = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: 'Whitespace Rename Candidate' });
    expect(renameTarget.status).to.equal(201);

    const renameCollision = await request(app)
      .put(`/api/categories/${renameTarget.body.category.id}`)
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: '\twhitespace normalization\n' });

    expect(leadingTab.status).to.equal(409);
    expect(trailingNewline.status).to.equal(409);
    expect(renameCollision.status).to.equal(409);
  });

  it('should reject invalid category names', async function () {
    const missingName = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({});
    const nullRequestBody = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send(null);
    const emptyRequestBody = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send();
    const nullName = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: null });
    const emptyName = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: '   ' });
    const nonStringName = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: 123 });
    const tooLongName = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: 'a'.repeat(101) });

    expect(missingName.status).to.equal(400);
    expect(nullRequestBody.status).to.equal(400);
    expect(emptyRequestBody.status).to.equal(400);
    expect(nullName.status).to.equal(400);
    expect(emptyName.status).to.equal(400);
    expect(nonStringName.status).to.equal(400);
    expect(tooLongName.status).to.equal(400);
  });

  it('should reject invalid names when renaming', async function () {
    const nullRequestBody = await request(app)
      .put(`/api/categories/${firstCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`)
      .send(null);
    const emptyRequestBody = await request(app)
      .put(`/api/categories/${firstCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`)
      .send();
    const nullName = await request(app)
      .put(`/api/categories/${firstCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: null });
    const emptyName = await request(app)
      .put(`/api/categories/${firstCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: '   ' });
    const tooLongName = await request(app)
      .put(`/api/categories/${firstCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: 'b'.repeat(101) });

    expect(nullRequestBody.status).to.equal(400);
    expect(emptyRequestBody.status).to.equal(400);
    expect(nullName.status).to.equal(400);
    expect(emptyName.status).to.equal(400);
    expect(tooLongName.status).to.equal(400);
  });

  it('should rename a category', async function () {
    const response = await request(app)
      .put(`/api/categories/${firstCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: '  Projects  ' });

    expect(response.status).to.equal(200);
    expect(response.body.category.name).to.equal('Projects');
  });

  it('should reject duplicate names when renaming', async function () {
    const firstDuplicate = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: 'Archive' });

    expect(firstDuplicate.status).to.equal(201);

    const response = await request(app)
      .put(`/api/categories/${firstCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: ' archive ' });

    expect(response.status).to.equal(409);
  });

  it('should prevent cross-user category access', async function () {
    const getResponse = await request(app)
      .get(`/api/categories/${secondCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`);
    const updateResponse = await request(app)
      .put(`/api/categories/${secondCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: 'Stolen' });
    const deleteResponse = await request(app)
      .delete(`/api/categories/${secondCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`);

    expect(getResponse.status).to.equal(404);
    expect(updateResponse.status).to.equal(404);
    expect(deleteResponse.status).to.equal(404);
  });

  it('should keep notes intact and uncategorized when deleting a category', async function () {
    const categoryResponse = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: 'Temporary' });

    expect(categoryResponse.status).to.equal(201);
    const temporaryCategoryId = categoryResponse.body.category.id;

    const noteResponse = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({
        title: 'Categorized Test Note',
        content: 'This note should survive category deletion.',
      });

    expect(noteResponse.status).to.equal(201);
    const noteId = noteResponse.body.note.id;

    await pool.query(
      'UPDATE notes SET category_id = $1 WHERE id = $2 AND user_id = $3',
      [temporaryCategoryId, noteId, firstUserId],
    );

    const deleteResponse = await request(app)
      .delete(`/api/categories/${temporaryCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`);

    expect(deleteResponse.status).to.equal(200);

    const noteResult = await pool.query(
      'SELECT category_id FROM notes WHERE id = $1',
      [noteId],
    );

    expect(noteResult.rows).to.have.length(1);
    expect(noteResult.rows[0].category_id).to.equal(null);
  });

  it('should reject invalid category IDs', async function () {
    const getResponse = await request(app)
      .get('/api/categories/abc')
      .set('Authorization', `Bearer ${firstToken}`);
    const decimalResponse = await request(app)
      .get('/api/categories/1.5')
      .set('Authorization', `Bearer ${firstToken}`);
    const updateResponse = await request(app)
      .put('/api/categories/0')
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ name: 'Invalid' });
    const deleteResponse = await request(app)
      .delete('/api/categories/-1')
      .set('Authorization', `Bearer ${firstToken}`);
    const overflowResponses = await Promise.all([
      request(app)
        .get('/api/categories/2147483648')
        .set('Authorization', `Bearer ${firstToken}`),
      request(app)
        .put('/api/categories/2147483648')
        .set('Authorization', `Bearer ${firstToken}`)
        .send({ name: 'Overflow' }),
      request(app)
        .delete('/api/categories/2147483648')
        .set('Authorization', `Bearer ${firstToken}`),
    ]);
    const maximumIntegerResponse = await request(app)
      .get('/api/categories/2147483647')
      .set('Authorization', `Bearer ${firstToken}`);

    expect(getResponse.status).to.equal(400);
    expect(decimalResponse.status).to.equal(400);
    expect(updateResponse.status).to.equal(400);
    expect(deleteResponse.status).to.equal(400);
    expect(overflowResponses.every((response) => response.status === 400)).to.equal(true);
    expect(maximumIntegerResponse.status).to.equal(404);
  });

  it('should delete an owned category', async function () {
    const response = await request(app)
      .delete(`/api/categories/${firstCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`);

    expect(response.status).to.equal(200);

    const getResponse = await request(app)
      .get(`/api/categories/${firstCategoryId}`)
      .set('Authorization', `Bearer ${firstToken}`);

    expect(getResponse.status).to.equal(404);
  });

  after(async function () {
    if (firstTestEmail && secondTestEmail) {
      await pool.query(
        'DELETE FROM users WHERE email = ANY($1)',
        [[firstTestEmail, secondTestEmail]],
      );
    }
  });
});
