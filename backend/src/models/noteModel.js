
const pool = require('../config/database');
const { randomUUID } = require('crypto');

const createNote = async (userId, title, content, categoryId = null) => {
  const query = `
    INSERT INTO notes (user_id, title, content, category_id)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `;

  const result = await pool.query(query, [
    userId,
    title,
    content,
    categoryId,
  ]);

  return result.rows[0];
};

const getAllNotes = async (userId) => {
  const query = `
    SELECT *
    FROM notes
    WHERE user_id = $1 AND deleted_at IS NULL
    ORDER BY is_pinned DESC, updated_at DESC NULLS LAST
  `;

  const result = await pool.query(query, [userId]);

  return result.rows;
};

const getTrashedNotes = async (userId) => {
  const query = `
    SELECT *
    FROM notes
    WHERE user_id = $1 AND deleted_at IS NOT NULL
    ORDER BY deleted_at DESC
  `;

  const result = await pool.query(query, [userId]);
  return result.rows;
};

const getNoteById = async (noteId, userId) => {
  const query = `
    SELECT *
    FROM notes
    WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
  `;

  const result = await pool.query(query, [
    noteId,
    userId,
  ]);

  return result.rows[0];
};

const updateNote = async (
  noteId,
  userId,
  title,
  content,
  categoryId,
  updateCategory,
) => {
  const query = `
    UPDATE notes
    SET
      title = COALESCE($3, title),
      content = COALESCE($4, content),
      category_id = CASE WHEN $5 THEN $6 ELSE category_id END,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
    RETURNING *
  `;

  const result = await pool.query(query, [
    noteId,
    userId,
    title,
    content,
    updateCategory,
    categoryId,
  ]);

  return result.rows[0];
};

const trashNote = async (noteId, userId) => {
  const trashToken = randomUUID();
  const query = `
    UPDATE notes
    SET deleted_at = CURRENT_TIMESTAMP,
        trash_token = $3,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
    RETURNING *
  `;

  const result = await pool.query(query, [
    noteId,
    userId,
    trashToken,
  ]);

  return result.rows[0];
};

const restoreNote = async (noteId, userId) => {
  const query = `
    UPDATE notes
    SET deleted_at = NULL,
        trash_token = NULL,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1 AND user_id = $2 AND deleted_at IS NOT NULL
    RETURNING *
  `;

  const result = await pool.query(query, [noteId, userId]);
  return result.rows[0];
};

const permanentlyDeleteNote = async (noteId, userId, trashToken) => {
  const query = `
    DELETE FROM notes
    WHERE id = $1
      AND user_id = $2
      AND deleted_at IS NOT NULL
      AND trash_token = $3
    RETURNING id
  `;

  const result = await pool.query(query, [noteId, userId, trashToken]);
  return result.rows[0];
};

const permanentlyDeleteAnyNote = async (noteId, userId) => {
  const query = `
    DELETE FROM notes
    WHERE id = $1 AND user_id = $2
    RETURNING id
  `;

  const result = await pool.query(query, [noteId, userId]);
  return result.rows[0];
};

const toggleNoteStatus = async (noteId, userId, statusColumn) => {
  const allowedColumns = {
    is_favourite: 'is_favourite',
    is_pinned: 'is_pinned',
    is_archived: 'is_archived',
  };
  const column = allowedColumns[statusColumn];

  if (!column) {
    throw new Error('Invalid note status column.');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const ownershipResult = await client.query(
      `
        SELECT id, deleted_at
        FROM notes
        WHERE id = $1 AND user_id = $2
        FOR UPDATE
      `,
      [noteId, userId],
    );

    const existingNote = ownershipResult.rows[0];
    if (!existingNote) {
      await client.query('COMMIT');
      return { type: 'not_found' };
    }
    if (existingNote.deleted_at !== null) {
      await client.query('COMMIT');
      return { type: 'trashed' };
    }

    const updateResult = await client.query(
      `
        UPDATE notes
        SET
          ${column} = NOT COALESCE(${column}, false),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
          AND user_id = $2
          AND deleted_at IS NULL
        RETURNING *
      `,
      [noteId, userId],
    );

    const updatedNote = updateResult.rows[0];
    if (!updatedNote) {
      const currentNoteResult = await client.query(
        `
          SELECT id, deleted_at
          FROM notes
          WHERE id = $1 AND user_id = $2
        `,
        [noteId, userId],
      );
      const currentNote = currentNoteResult.rows[0];

      if (!currentNote) {
        await client.query('COMMIT');
        return { type: 'not_found' };
      }
      if (currentNote.deleted_at !== null) {
        await client.query('COMMIT');
        return { type: 'trashed' };
      }

      throw new Error('Note status update returned no row for an active note.');
    }

    await client.query('COMMIT');
    return {
      type: 'updated',
      note: updatedNote,
    };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  createNote,
  getAllNotes,
  getTrashedNotes,
  getNoteById,
  updateNote,
  trashNote,
  restoreNote,
  permanentlyDeleteNote,
  permanentlyDeleteAnyNote,
  toggleNoteStatus,
};
