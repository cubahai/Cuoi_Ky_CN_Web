import { pool } from '../config/database.js';

const SELECT_FIELDS = `
  id,
  name,
  category,
  brand,
  price::FLOAT AS price,
  original_price::FLOAT AS "originalPrice",
  stock::INT AS stock,
  warranty,
  status,
  specs,
  image_url AS "imageUrl"
`;

export const ProductModel = {
  async findAll({ search, category, brand, status }) {
    const conditions = [];
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(name ILIKE $${values.length} OR id ILIKE $${values.length})`);
    }
    if (category && category !== 'all') {
      values.push(category);
      conditions.push(`category = $${values.length}`);
    }
    if (brand && brand !== 'all') {
      values.push(brand);
      conditions.push(`brand = $${values.length}`);
    }
    if (status && status !== 'all') {
      values.push(status);
      conditions.push(`status = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT ${SELECT_FIELDS}
      FROM products
      ${whereClause}
      ORDER BY created_at DESC
    `;

    const { rows } = await pool.query(query, values);
    return rows;
  },

  async findById(id) {
    const { rows } = await pool.query(
      `SELECT ${SELECT_FIELDS} FROM products WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  },

  async create(data) {
    const query = `
      INSERT INTO products (id, name, category, brand, price, original_price, stock, warranty, status, specs, image_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING ${SELECT_FIELDS}
    `;
    const values = [
      data.id,
      data.name,
      data.category,
      data.brand,
      data.price,
      data.originalPrice || data.price,
      data.stock,
      data.warranty || '36 tháng',
      data.status,
      data.specs || '',
      data.imageUrl || ''
    ];
    const { rows } = await pool.query(query, values);
    return rows[0];
  },

  async update(id, data) {
    const query = `
      UPDATE products
      SET name = $1,
          category = $2,
          brand = $3,
          price = $4,
          original_price = $5,
          stock = $6,
          warranty = $7,
          status = $8,
          specs = $9,
          image_url = $10
      WHERE id = $11
      RETURNING ${SELECT_FIELDS}
    `;
    const values = [
      data.name,
      data.category,
      data.brand,
      data.price,
      data.originalPrice || data.price,
      data.stock,
      data.warranty,
      data.status,
      data.specs,
      data.imageUrl,
      id
    ];
    const { rows } = await pool.query(query, values);
    return rows[0] || null;
  },

  async delete(id) {
    const { rowCount } = await pool.query('DELETE FROM products WHERE id = $1', [id]);
    return rowCount > 0;
  }
};