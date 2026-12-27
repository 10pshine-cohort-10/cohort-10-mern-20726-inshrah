
const pool = require('../config/database');

const createUser = async (name, email, passwordHash) => {
  const query = `
    INSERT INTO users (name, email, password_hash)
    VALUES ($1, $2, $3)
    RETURNING id, name, email, created_at, token_version
  `;

  const result = await pool.query(query, [
    name,
    email,
    passwordHash,
  ]);

  return result.rows[0];
};

const findUserByEmail = async (email) => {
  const query = `
    SELECT * FROM users
    WHERE email = $1
  `;

  const result = await pool.query(query, [email]);

  return result.rows[0];
};

const findUserById = async (userId) => {
  const query = `
    SELECT id, name, email, password_hash, created_at, token_version
    FROM users
    WHERE id = $1
  `;

  const result = await pool.query(query, [userId]);
  return result.rows[0];
};

const getUserTokenVersion = async (userId) => {
  const query = `
    SELECT token_version
    FROM users
    WHERE id = $1
  `;

  const result = await pool.query(query, [userId]);
  return result.rows[0]?.token_version;
};

const updateUserName = async (userId, name) => {
  const query = `
    UPDATE users
    SET name = $2
    WHERE id = $1
    RETURNING id, name, email, created_at
  `;

  const result = await pool.query(query, [userId, name]);
  return result.rows[0];
};

const changeUserPassword = async (userId, currentPasswordHash, newPasswordHash) => {
  const query = `
    UPDATE users
    SET
      password_hash = $3,
      token_version = token_version + 1
    WHERE id = $1 AND password_hash = $2
    RETURNING id, token_version
  `;

  const result = await pool.query(query, [
    userId,
    currentPasswordHash,
    newPasswordHash,
  ]);
  return result.rows[0];
};

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  getUserTokenVersion,
  updateUserName,
  changeUserPassword,
};
