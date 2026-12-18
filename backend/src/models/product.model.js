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
  async findAll({ search, category, brand, status, minPrice, maxPrice, page, limit, sort }) {
    const conditions = [];
    const values = [];
    const paginated = page !== undefined || limit !== undefined;

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(name ILIKE $${values.length} OR id ILIKE $${values.length} OR brand ILIKE $${values.length} OR category ILIKE $${values.length} OR specs ILIKE $${values.length})`);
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

    if (minPrice !== undefined) {
      values.push(minPrice);
      conditions.push('price >= $' + values.length);
    }
    if (maxPrice !== undefined) {
      values.push(maxPrice);
      conditions.push('price <= $' + values.length);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderBy = sort === 'price-asc'
      ? 'price ASC, id ASC'
      : sort === 'price-desc'
        ? 'price DESC, id ASC'
        : 'created_at DESC, id ASC';

    if (!paginated) {
      const { rows } = await pool.query(
        `SELECT ${SELECT_FIELDS} FROM products ${whereClause} ORDER BY ${orderBy}`,
        values
      );
      return rows;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM products ${whereClause}`,
      values
    );
    const totalItems = countResult.rows[0].total;
    const totalPages = Math.ceil(totalItems / limit);
    const currentPage = totalPages === 0 ? 1 : Math.min(page, totalPages);
    const pageValues = [...values, limit, (currentPage - 1) * limit];
    const { rows } = await pool.query(
      `SELECT ${SELECT_FIELDS} FROM products ${whereClause} ORDER BY ${orderBy} LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      pageValues
    );
    const brandResult = await pool.query(
      `SELECT DISTINCT brand FROM products WHERE status = 'active' AND brand IS NOT NULL AND brand <> '' ORDER BY brand`
    );

    return {
      data: rows,
      pagination: { page: currentPage, limit, totalItems, totalPages },
      facets: { brands: brandResult.rows.map(row => row.brand) }
    };
  },

  async findBestSelling(limit = 10) {
    const { rows } = await pool.query(
      `WITH completed_sales AS (
         SELECT oi.sku, SUM(oi.qty)::bigint AS sold_count
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         WHERE o.status = 'completed'
           AND o.payment_status = 'paid'
         GROUP BY oi.sku
       )
       SELECT
         p.id,
         p.name,
         p.category,
         p.brand,
         p.price::FLOAT AS price,
         p.original_price::FLOAT AS "originalPrice",
         p.stock::INT AS stock,
         p.warranty,
         p.status,
         p.specs,
         p.image_url AS "imageUrl",
         completed_sales.sold_count AS "soldCount"
       FROM completed_sales
       JOIN products p ON p.id = completed_sales.sku
       WHERE p.status = 'active'
         AND completed_sales.sold_count > 0
       ORDER BY completed_sales.sold_count DESC, p.id ASC
       LIMIT $1`,
      [limit]
    );

    return rows.map(row => ({
      ...row,
      soldCount: Number(row.soldCount)
    }));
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
