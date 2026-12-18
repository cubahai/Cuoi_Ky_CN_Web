import { pool } from '../config/database.js';

export async function findByEmail(email) {
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.password_hash, u.role,
            u.customer_id AS "customerId", c.name, c.status
     FROM users u
     LEFT JOIN customers c ON c.id = u.customer_id
     WHERE lower(u.email) = lower($1)`,
    [email]
  );

  return rows[0];
}