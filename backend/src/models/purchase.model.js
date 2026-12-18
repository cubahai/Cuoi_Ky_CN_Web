export async function readOrders(db, customer, id = null) {
  const { rows } = await db.query(
    `SELECT
       o.id,
       o.status,
       o.created_at AS "createdAt",
       o.customer_name AS name,
       o.customer_phone AS phone,
       o.shipping_address AS address,
       o.notes,
       o.total::float AS total,
       o.payment_method AS "paymentMethod",
       o.payment_status AS "paymentStatus",

       COALESCE((
         SELECT json_agg(
           json_build_object(
             'sku', i.sku,
             'name', i.name,
             'price', i.price,
             'qty', i.qty,
             'imageUrl', p.image_url
           ) ORDER BY i.id
         )

         FROM order_items i

         LEFT JOIN products p
           ON p.id = i.sku

         WHERE i.order_id = o.id
       ), '[]'::json) AS items

     FROM orders o

     WHERE o.customer_id = $1
       AND ($2::varchar IS NULL OR o.id = $2)

     ORDER BY o.created_at DESC, o.id DESC`,
    [customer, id]
  );

  return rows;
}

// Hủy đơn hàng
export async function cancelOrder(db, customer, id) {
  const result = await db.query(
    'SELECT public.cancel_my_order($1,$2) AS ok',
    [customer, id]
  );

  return result.rows[0].ok;
}

// Xác nhận đã nhận hàng
export async function receiveOrder(db, customer, id) {
  const result = await db.query(
    `UPDATE orders
     SET status = 'completed'

     WHERE customer_id = $1
       AND id = $2
       AND status = 'shipping'
       AND payment_method = 'COD'
       AND payment_status = 'unpaid'`,
    [customer, id]
  );

  return result.rowCount === 1;
}