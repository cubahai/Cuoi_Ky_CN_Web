import { pool } from '../config/database.js';

export const AuthModel = {
  async createUser({ name, email, phone, passwordHash }) {
    // Một câu SQL cho cả hai bảng. Nếu tạo tài khoản thất bại,
    // hồ sơ cũng được hoàn tác.
    const query = `
      WITH new_customer AS (
        INSERT INTO customers (name, email, phone)
        VALUES ($1, $2, $3)
        RETURNING id, email
      )
      INSERT INTO users (customer_id, email, password_hash, role)
      SELECT id, email, $4, 'user' FROM new_customer
      RETURNING customer_id AS "customerId", email, role
    `;

    const { rows } = await pool.query(query, [
      name,
      email,
      phone,
      passwordHash
    ]);

    return rows[0];
  },
};