import { pool } from '../config/database.js';

// Lấy thông tin cá nhân
export async function getProfile(userId) {
  const { rows } = await pool.query(
    `SELECT
       c.name,
       c.email,
       c.phone,
       c.address
     FROM customers c
     JOIN users u ON u.customer_id = c.id
     WHERE u.id = $1
       AND u.role = 'user'
       AND c.status = 'active'`,
    [userId]
  );

  return rows[0];
}

// Cập nhật thông tin cá nhân
export async function updateProfile(
  userId,
  name,
  phone,
  address
) {
  const { rows } = await pool.query(
    `UPDATE customers c
     SET
       name = COALESCE($2, c.name),
       phone = COALESCE($3, c.phone),
       address = CASE
         WHEN $4 THEN NULLIF($5, '')
         ELSE c.address
       END
     FROM users u
     WHERE u.customer_id = c.id
       AND u.id = $1
       AND u.role = 'user'
       AND c.status = 'active'
     RETURNING
       c.name,
       c.email,
       c.phone,
       c.address`,
    [
      userId,
      name,
      phone,
      address !== undefined,
      address
    ]
  );

  return rows[0];
}