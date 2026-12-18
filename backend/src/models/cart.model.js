import { pool } from '../config/database.js';

// Xác định khách hàng từ tài khoản đăng nhập
// và thực hiện thao tác giỏ hàng trong một giao dịch
export async function withCart(userId, work) {
  const db = await pool.connect();

  try {
    await db.query('BEGIN');

    const { rows } = await db.query(
      `SELECT c.id
       FROM customers c
       JOIN users u ON u.customer_id = c.id
       WHERE u.id = $1
         AND u.role = 'user'
         AND c.status = 'active'
       FOR UPDATE OF c`,
      [userId]
    );

    const data = rows.length
      ? await work(db, rows[0].id)
      : null;

    await db.query('COMMIT');

    return data;

  } catch (error) {
    await db.query('ROLLBACK');

    throw error;

  } finally {
    db.release();
  }
}

// Lấy danh sách sản phẩm trong giỏ hàng
export async function readCart(db, customerId) {
  const { rows } = await db.query(
    `SELECT
        i.quantity,
        p.id,
        p.name,
        p.brand,
        p.category,
        p.price::float AS price,
        p.original_price::float AS "originalPrice",
        p.stock,
        p.status,
        p.warranty,
        p.specs,
        p.image_url AS "imageUrl"
     FROM cart_items i
     JOIN products p ON p.id = i.product_id
     WHERE i.customer_id = $1
     ORDER BY i.id DESC`,
    [customerId]
  );

  return rows.map(({ quantity, ...product }) => ({
    product,
    quantity
  }));
}

// Kiểm tra tồn kho và số lượng hiện tại trong giỏ
export async function getStock(db, customerId, productId) {
  const { rows } = await db.query(
    `SELECT
        p.stock,
        p.status,
        i.quantity
     FROM products p
     LEFT JOIN cart_items i
       ON i.product_id = p.id
       AND i.customer_id = $1
     WHERE p.id = $2
     FOR SHARE OF p`,
    [customerId, productId]
  );

  return rows[0];
}

// Thêm mới hoặc cập nhật số lượng sản phẩm
export async function saveItem(
  db,
  customerId,
  productId,
  quantity
) {
  await db.query(
    `INSERT INTO cart_items (
        customer_id,
        product_id,
        quantity
     )
     VALUES ($1, $2, $3)
     ON CONFLICT (customer_id, product_id)
     DO UPDATE SET quantity = EXCLUDED.quantity`,
    [customerId, productId, quantity]
  );
}

// Xóa một sản phẩm hoặc xóa toàn bộ giỏ hàng
export async function deleteItems(
  db,
  customerId,
  productId
) {
  await db.query(
    `DELETE FROM cart_items
     WHERE customer_id = $1
       AND (
         $2::varchar IS NULL
         OR product_id = $2
       )`,
    [customerId, productId]
  );
}