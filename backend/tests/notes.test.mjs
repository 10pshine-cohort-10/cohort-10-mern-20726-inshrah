
import './test-bootstrap.cjs';
import { expect } from 'chai';
import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/database.js';
import { toggleNoteStatus } from '../src/models/noteModel.js';

describe('Notes API Tests', function () {
  let token;
  let secondUserToken;
  let secondUserId;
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
    secondUserId = secondSignup.body.user.id;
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
    expect(response.body.note.category_id).to.equal(null);

    noteId = response.body.note.id;
  });

  it('should list pinned notes before newer unpinned notes', async function () {
    const pinnedNoteResponse = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Pinned ordering candidate', content: '' });
    expect(pinnedNoteResponse.status).to.equal(201);

    const pinResponse = await request(app)
      .patch(`/api/notes/${pinnedNoteResponse.body.note.id}/pin`)
      .set('Authorization', `Bearer ${token}`);
    expect(pinResponse.status).to.equal(200);
    expect(pinResponse.body.note.is_pinned).to.equal(true);

    const newNoteResponse = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'New unpinned ordering candidate', content: '' });
    expect(newNoteResponse.status).to.equal(201);

    const listResponse = await request(app)
      .get('/api/notes')
      .set('Authorization', `Bearer ${token}`);
    expect(listResponse.status).to.equal(200);

    const noteIds = listResponse.body.notes.map((note) => note.id);
    expect(noteIds.indexOf(pinnedNoteResponse.body.note.id))
      .to.be.lessThan(noteIds.indexOf(newNoteResponse.body.note.id));
  });

  it('should create a note with an owned category', async function () {
    const categoryResponse = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Create Note Category' });
    expect(categoryResponse.status).to.equal(201);

    const response = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Categorized Note',
        content: 'Category is assigned at creation.',
        category_id: categoryResponse.body.category.id,
      });

    expect(response.status).to.equal(201);
    expect(response.body.note.category_id).to.equal(categoryResponse.body.category.id);
  });

  it('should assign, preserve, change, and clear a note category', async function () {
    const firstCategoryResponse = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'First Note Category' });
    const secondCategoryResponse = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Second Note Category' });
    const firstCategoryId = firstCategoryResponse.body.category.id;
    const secondCategoryId = secondCategoryResponse.body.category.id;

    const assignResponse = await request(app)
      .put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ category_id: firstCategoryId });
    expect(assignResponse.status).to.equal(200);
    expect(assignResponse.body.note.category_id).to.equal(firstCategoryId);

    const preserveResponse = await request(app)
      .put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Category preserved when omitted' });
    expect(preserveResponse.status).to.equal(200);
    expect(preserveResponse.body.note.category_id).to.equal(firstCategoryId);

    const changeResponse = await request(app)
      .put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ category_id: secondCategoryId });
    expect(changeResponse.status).to.equal(200);
    expect(changeResponse.body.note.category_id).to.equal(secondCategoryId);

    const clearResponse = await request(app)
      .put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ category_id: null });
    expect(clearResponse.status).to.equal(200);
    expect(clearResponse.body.note.category_id).to.equal(null);
  });

  it('should reject another user category without creating or changing notes', async function () {
    const categoryResponse = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${secondUserToken}`)
      .send({ name: 'Private Note Category' });
    expect(categoryResponse.status).to.equal(201);
    const foreignCategoryId = categoryResponse.body.category.id;

    const createResponse = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Should Not Be Created',
        category_id: foreignCategoryId,
      });
    expect(createResponse.status).to.equal(400);

    const existingNote = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);
    const previousCategoryId = existingNote.body.note.category_id;

    const updateResponse = await request(app)
      .put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ category_id: foreignCategoryId });
    expect(updateResponse.status).to.equal(400);

    const unchangedNote = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(unchangedNote.status).to.equal(200);
    expect(unchangedNote.body.note.category_id).to.equal(previousCategoryId);

    const listResponse = await request(app)
      .get('/api/notes')
      .set('Authorization', `Bearer ${token}`);
    expect(
      listResponse.body.notes.some((note) => note.title === 'Should Not Be Created'),
    ).to.equal(false);
  });

  it('should reject invalid category IDs without modifying notes', async function () {
    const invalidCategoryIds = [
      0,
      -1,
      1.5,
      'abc',
      '2147483648',
      {},
      true,
    ];

    const beforeResponse = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);
    const originalTitle = beforeResponse.body.note.title;
    const originalCategoryId = beforeResponse.body.note.category_id;

    for (const [index, categoryId] of invalidCategoryIds.entries()) {
      const createResponse = await request(app)
        .post('/api/notes')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: `Invalid Category Creation ${index}`,
          category_id: categoryId,
        });
      expect(createResponse.status).to.equal(400);

      const updateResponse = await request(app)
        .put(`/api/notes/${noteId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Should Remain Unchanged',
          category_id: categoryId,
        });
      expect(updateResponse.status).to.equal(400);
    }

    const afterResponse = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(afterResponse.body.note.title).to.equal(originalTitle);
    expect(afterResponse.body.note.category_id).to.equal(originalCategoryId);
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

  it('should reject null and array bodies for note creation and update', async function () {
    const beforeResponse = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);
    const previousTitle = beforeResponse.body.note.title;

    for (const body of [null, []]) {
      const createResponse = await request(app)
        .post('/api/notes')
        .set('Authorization', `Bearer ${token}`)
        .send(body);
      const updateResponse = await request(app)
        .put(`/api/notes/${noteId}`)
        .set('Authorization', `Bearer ${token}`)
        .send(body);

      expect(createResponse.status).to.equal(400);
      expect(updateResponse.status).to.equal(400);
    }

    const noteResponse = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(noteResponse.status).to.equal(200);
    expect(noteResponse.body.note.title).to.equal(previousTitle);
  });

  it('should reject requests without an authentication token', async function () {
    const response = await request(app).get('/api/notes');
    const trashResponse = await request(app).get('/api/notes/trash');
    const restoreResponse = await request(app).patch(`/api/notes/${noteId}/restore`);
    const permanentDeleteResponse = await request(app)
      .delete(`/api/notes/${noteId}/permanent`);
    const trashNoteResponse = await request(app)
      .post(`/api/notes/${noteId}/trash`);
    const legacyDeleteResponse = await request(app)
      .delete(`/api/notes/${noteId}`);

    expect(response.status).to.equal(401);
    expect(trashResponse.status).to.equal(401);
    expect(restoreResponse.status).to.equal(401);
    expect(permanentDeleteResponse.status).to.equal(401);
    expect(trashNoteResponse.status).to.equal(401);
    expect(legacyDeleteResponse.status).to.equal(401);

    const noteResponse = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(noteResponse.status).to.equal(200);
    expect(noteResponse.body.note.deleted_at).to.equal(null);
  });

  it('should reject an invalid note ID', async function () {
    const response = await request(app)
      .get('/api/notes/abc')
      .set('Authorization', `Bearer ${token}`);
    const restoreResponse = await request(app)
      .patch('/api/notes/abc/restore')
      .set('Authorization', `Bearer ${token}`);
    const permanentDeleteResponse = await request(app)
      .delete('/api/notes/0/permanent')
      .set('Authorization', `Bearer ${token}`);
    const invalidTrashResponses = [];

    for (const invalidId of ['abc', '0', '-1', '1.5', '2147483648']) {
      invalidTrashResponses.push(
        await request(app)
          .post(`/api/notes/${invalidId}/trash`)
          .set('Authorization', `Bearer ${token}`),
      );
    }

    expect(response.status).to.equal(400);
    expect(restoreResponse.status).to.equal(400);
    expect(permanentDeleteResponse.status).to.equal(400);
    expect(invalidTrashResponses.every((result) => result.status === 400)).to.equal(true);

    const noteResponse = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(noteResponse.status).to.equal(200);
    expect(noteResponse.body.note.deleted_at).to.equal(null);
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

  it('should toggle favourite, pin, and archive statuses repeatedly', async function () {
    const statuses = [
      ['favourite', 'is_favourite'],
      ['pin', 'is_pinned'],
      ['archive', 'is_archived'],
    ];

    for (const [endpoint, column] of statuses) {
      const firstToggle = await request(app)
        .patch(`/api/notes/${noteId}/${endpoint}`)
        .set('Authorization', `Bearer ${token}`);

      expect(firstToggle.status).to.equal(200);
      expect(firstToggle.body.success).to.equal(true);
      expect(firstToggle.body.note[column]).to.equal(true);

      const secondToggle = await request(app)
        .patch(`/api/notes/${noteId}/${endpoint}`)
        .set('Authorization', `Bearer ${token}`);

      expect(secondToggle.status).to.equal(200);
      expect(secondToggle.body.success).to.equal(true);
      expect(secondToggle.body.note[column]).to.equal(false);
    }
  });

  it('should reject unauthenticated note status changes', async function () {
    const favouriteResponse = await request(app)
      .patch(`/api/notes/${noteId}/favourite`);
    const pinResponse = await request(app)
      .patch(`/api/notes/${noteId}/pin`);
    const archiveResponse = await request(app)
      .patch(`/api/notes/${noteId}/archive`);

    expect(favouriteResponse.status).to.equal(401);
    expect(pinResponse.status).to.equal(401);
    expect(archiveResponse.status).to.equal(401);
  });

  it('should reject invalid note IDs for status changes', async function () {
    const favouriteResponse = await request(app)
      .patch('/api/notes/abc/favourite')
      .set('Authorization', `Bearer ${token}`);
    const pinResponse = await request(app)
      .patch('/api/notes/0/pin')
      .set('Authorization', `Bearer ${token}`);
    const archiveResponse = await request(app)
      .patch('/api/notes/-1/archive')
      .set('Authorization', `Bearer ${token}`);

    expect(favouriteResponse.status).to.equal(400);
    expect(pinResponse.status).to.equal(400);
    expect(archiveResponse.status).to.equal(400);
  });

  it('should prevent users from changing another user’s note status', async function () {
    const favouriteResponse = await request(app)
      .patch(`/api/notes/${secondUserNoteId}/favourite`)
      .set('Authorization', `Bearer ${token}`);
    const pinResponse = await request(app)
      .patch(`/api/notes/${secondUserNoteId}/pin`)
      .set('Authorization', `Bearer ${token}`);
    const archiveResponse = await request(app)
      .patch(`/api/notes/${secondUserNoteId}/archive`)
      .set('Authorization', `Bearer ${token}`);

    expect(favouriteResponse.status).to.equal(404);
    expect(pinResponse.status).to.equal(404);
    expect(archiveResponse.status).to.equal(404);
  });

  it('should reject status changes for trashed notes', async function () {
    await pool.query(
      `UPDATE notes
       SET deleted_at = CURRENT_TIMESTAMP,
           trash_token = '00000000-0000-4000-8000-000000000001'
       WHERE id = $1 AND user_id = $2`,
      [secondUserNoteId, secondUserId],
    );

    const favouriteResponse = await request(app)
      .patch(`/api/notes/${secondUserNoteId}/favourite`)
      .set('Authorization', `Bearer ${secondUserToken}`);
    const pinResponse = await request(app)
      .patch(`/api/notes/${secondUserNoteId}/pin`)
      .set('Authorization', `Bearer ${secondUserToken}`);
    const archiveResponse = await request(app)
      .patch(`/api/notes/${secondUserNoteId}/archive`)
      .set('Authorization', `Bearer ${secondUserToken}`);

    expect(favouriteResponse.status).to.equal(409);
    expect(pinResponse.status).to.equal(409);
    expect(archiveResponse.status).to.equal(409);
  });

  it('should isolate trashed-note listing and actions by owner', async function () {
    const firstUserTrash = await request(app)
      .get('/api/notes/trash')
      .set('Authorization', `Bearer ${token}`);
    const secondUserTrash = await request(app)
      .get('/api/notes/trash')
      .set('Authorization', `Bearer ${secondUserToken}`);

    expect(firstUserTrash.status).to.equal(200);
    expect(
      firstUserTrash.body.notes.some((note) => note.id === secondUserNoteId),
    ).to.equal(false);
    expect(secondUserTrash.status).to.equal(200);
    expect(
      secondUserTrash.body.notes.some((note) => note.id === secondUserNoteId),
    ).to.equal(true);

    const trashResponse = await request(app)
      .post(`/api/notes/${secondUserNoteId}/trash`)
      .set('Authorization', `Bearer ${token}`);
    const restoreResponse = await request(app)
      .patch(`/api/notes/${secondUserNoteId}/restore`)
      .set('Authorization', `Bearer ${token}`);
    const permanentDeleteResponse = await request(app)
      .delete(`/api/notes/${secondUserNoteId}/permanent`)
      .set('Authorization', `Bearer ${token}`)
      .send({ trash_token: 'a1b2c3d4-e5f6-4789-8abc-def012345678' });

    expect(trashResponse.status).to.equal(404);
    expect(restoreResponse.status).to.equal(404);
    expect(permanentDeleteResponse.status).to.equal(404);
  });

  it('should reject permanent deletion of an active note', async function () {
    const response = await request(app)
      .delete(`/api/notes/${noteId}/permanent`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).to.equal(400);
  });

  it('should classify a status update that returns no row', async function () {
    const originalConnect = pool.connect;

    for (const currentNote of [
      { id: 10, deleted_at: new Date() },
      undefined,
    ]) {
      let selectCount = 0;
      pool.connect = async () => ({
        query: async (sql) => {
          const normalizedSql = sql.trim().toUpperCase();

          if (normalizedSql === 'BEGIN' || normalizedSql === 'COMMIT') {
            return { rows: [] };
          }
          if (normalizedSql.startsWith('SELECT ID, DELETED_AT')) {
            selectCount += 1;
            return {
              rows: selectCount === 1
                ? [{ id: 10, deleted_at: null }]
                : currentNote
                  ? [currentNote]
                  : [],
            };
          }
          if (normalizedSql.startsWith('UPDATE NOTES')) {
            return { rows: [] };
          }

          throw new Error(`Unexpected query in toggle test: ${sql}`);
        },
        release: () => {},
      });

      try {
        const result = await toggleNoteStatus(10, 20, 'is_favourite');
        expect(result.type).to.equal(currentNote ? 'trashed' : 'not_found');
        expect(result.note).to.equal(undefined);
      } finally {
        pool.connect = originalConnect;
      }
    }
  });

  it('should move an active note to trash', async function () {
    const response = await request(app)
      .post(`/api/notes/${noteId}/trash`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).to.equal(200);
    expect(response.body.success).to.equal(true);
    expect(response.body.operation).to.equal('trashed');
    expect(response.body.note.id).to.equal(noteId);
    expect(response.body.note.deleted_at).to.be.a('string');
    expect(response.body.note.trash_token).to.match(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });

  it('should reject repeatedly trashing a note', async function () {
    const response = await request(app)
      .post(`/api/notes/${noteId}/trash`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).to.equal(404);
  });

  it('should exclude trashed notes from normal listing and retrieval', async function () {
    const listResponse = await request(app)
      .get('/api/notes')
      .set('Authorization', `Bearer ${token}`);
    const getResponse = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);
    const trashResponse = await request(app)
      .get('/api/notes/trash')
      .set('Authorization', `Bearer ${token}`);

    expect(listResponse.status).to.equal(200);
    expect(listResponse.body.notes.some((note) => note.id === noteId)).to.equal(false);
    expect(getResponse.status).to.equal(404);
    expect(trashResponse.body.notes.some((note) => note.id === noteId)).to.equal(true);
  });

  it('should restore a trashed note and reject restoring it again', async function () {
    const response = await request(app)
      .patch(`/api/notes/${noteId}/restore`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).to.equal(200);
    expect(response.body.success).to.equal(true);
    expect(response.body.note.deleted_at).to.equal(null);

    const repeatedResponse = await request(app)
      .patch(`/api/notes/${noteId}/restore`)
      .set('Authorization', `Bearer ${token}`);

    expect(repeatedResponse.status).to.equal(404);
  });

  it('should reject a stale permanent-delete confirmation after restore and re-trash', async function () {
    const trashResponse = await request(app)
      .post(`/api/notes/${noteId}/trash`)
      .set('Authorization', `Bearer ${token}`);

    expect(trashResponse.status).to.equal(200);
    const confirmedTrashToken = trashResponse.body.note.trash_token;

    const restoreResponse = await request(app)
      .patch(`/api/notes/${noteId}/restore`)
      .set('Authorization', `Bearer ${token}`);
    expect(restoreResponse.status).to.equal(200);

    const editResponse = await request(app)
      .put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Edited between trash occurrences' });
    expect(editResponse.status).to.equal(200);

    const retrashResponse = await request(app)
      .post(`/api/notes/${noteId}/trash`)
      .set('Authorization', `Bearer ${token}`);
    expect(retrashResponse.status).to.equal(200);
    expect(retrashResponse.body.note.trash_token).not.to.equal(confirmedTrashToken);

    const staleDeleteResponse = await request(app)
      .delete(`/api/notes/${noteId}/permanent`)
      .set('Authorization', `Bearer ${token}`)
      .send({ trash_token: confirmedTrashToken });

    expect(staleDeleteResponse.status).to.equal(404);

    const permanentDeleteResponse = await request(app)
      .delete(`/api/notes/${noteId}/permanent`)
      .set('Authorization', `Bearer ${token}`)
      .send({ trash_token: retrashResponse.body.note.trash_token });

    expect(permanentDeleteResponse.status).to.equal(200);
    expect(permanentDeleteResponse.body.success).to.equal(true);
    expect(permanentDeleteResponse.body.operation).to.equal('permanently_deleted');

    const getResponse = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(getResponse.status).to.equal(404);
  });

  it('should return 404 for a permanently deleted note in trash', async function () {
    const response = await request(app)
      .get('/api/notes/trash')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).to.equal(200);
    expect(response.body.notes.some((note) => note.id === noteId)).to.equal(false);
  });

  it('preserves the legacy DELETE contract by permanently deleting active notes', async function () {
    const createResponse = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Legacy DELETE compatibility', content: '' });
    expect(createResponse.status).to.equal(201);
    const legacyNoteId = createResponse.body.note.id;

    const deleteResponse = await request(app)
      .delete(`/api/notes/${legacyNoteId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleteResponse.status).to.equal(200);
    expect(deleteResponse.body.success).to.equal(true);
    expect(deleteResponse.body.operation).to.equal('permanently_deleted');
    expect(deleteResponse.body.message).to.equal('Note deleted successfully.');

    const getResponse = await request(app)
      .get(`/api/notes/${legacyNoteId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getResponse.status).to.equal(404);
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
