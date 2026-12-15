
const pool = require('../config/database');

const createNote = async (userId, title, content) => {
  const query = `
    INSERT INTO notes (user_id, title, content)
    VALUES ($1, $2, $3)
    RETURNING *
  `;

  const result = await pool.query(query, [
    userId,
    title,
    content,
  ]);

  return result.rows[0];
};

const getAllNotes = async (userId) => {
  const query = `
    SELECT *
    FROM notes
    WHERE user_id = $1
    ORDER BY updated_at DESC
  `;

  const result = await pool.query(query, [userId]);

  return result.rows;
};

const getNoteById = async (noteId, userId) => {
  const query = `
    SELECT *
    FROM notes
    WHERE id = $1 AND user_id = $2
  `;

  const result = await pool.query(query, [
    noteId,
    userId,
  ]);

  return result.rows[0];
};

const updateNote = async (noteId, userId, title, content) => {
  const query = `
    UPDATE notes
    SET
      title = COALESCE($3, title),
      content = COALESCE($4, content),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $1 AND user_id = $2
    RETURNING *
  `;

  const result = await pool.query(query, [
    noteId,
    userId,
    title,
    content,
  ]);

  return result.rows[0];
};

const deleteNote = async (noteId, userId) => {
  const query = `
    DELETE FROM notes
    WHERE id = $1 AND user_id = $2
    RETURNING id
  `;

  const result = await pool.query(query, [
    noteId,
    userId,
  ]);

  return result.rows[0];
};

module.exports = {
  createNote,
  getAllNotes,
  getNoteById,
  updateNote,
  deleteNote,
};
