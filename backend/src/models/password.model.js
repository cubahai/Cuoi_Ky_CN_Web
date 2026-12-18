import { pool } from '../config/database.js';

// Lấy mật khẩu đã băm của khách hàng
export async function getPasswordHash(userId) {
  const { rows } = await pool.query(
    `SELECT u.password_hash
     FROM users u
     JOIN customers c ON c.id = u.customer_id
     WHERE u.id = $1
       AND u.role = 'user'
       AND c.status = 'active'`,
    [userId]
  );

  return rows[0]?.password_hash;
}

// Cập nhật mật khẩu mới
export async function replacePassword(
  userId,
  oldHash,
  newHash
) {
  const result = await pool.query(
    `UPDATE users u
     SET password_hash = $3
     FROM customers c
     WHERE u.id = $1
       AND u.password_hash = $2
       AND u.role = 'user'
       AND u.customer_id = c.id
       AND c.status = 'active'`,
    [userId, oldHash, newHash]
  );

  return result.rowCount === 1;
}