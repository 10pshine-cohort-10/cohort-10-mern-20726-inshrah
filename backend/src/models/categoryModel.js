const pool = require('../config/database');

const createCategory = async (userId, name) => {
  const query = `
    INSERT INTO categories (user_id, name)
    VALUES ($1, $2)
    RETURNING *
  `;

  const result = await pool.query(query, [userId, name]);
  return result.rows[0];
};

const getAllCategories = async (userId) => {
  const query = `
    SELECT *
    FROM categories
    WHERE user_id = $1
    ORDER BY lower(name), name
  `;

  const result = await pool.query(query, [userId]);
  return result.rows;
};

const getCategoryById = async (categoryId, userId) => {
  const query = `
    SELECT *
    FROM categories
    WHERE id = $1 AND user_id = $2
  `;

  const result = await pool.query(query, [categoryId, userId]);
  return result.rows[0];
};

const updateCategory = async (categoryId, userId, name) => {
  const query = `
    UPDATE categories
    SET
      name = $3,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $1 AND user_id = $2
    RETURNING *
  `;

  const result = await pool.query(query, [categoryId, userId, name]);
  return result.rows[0];
};

const deleteCategory = async (categoryId, userId) => {
  const query = `
    DELETE FROM categories
    WHERE id = $1 AND user_id = $2
    RETURNING id
  `;

  const result = await pool.query(query, [categoryId, userId]);
  return result.rows[0];
};

module.exports = {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
};
