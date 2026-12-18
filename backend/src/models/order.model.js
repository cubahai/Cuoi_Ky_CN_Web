export async function lockItems(db, customer, ids) {
  const { rows } = await db.query(
    `SELECT p.id, p.status, p.price::float AS price, p.stock, i.quantity
     FROM cart_items i JOIN products p ON p.id = i.product_id
     WHERE i.customer_id = $1 AND p.id = ANY($2::varchar[])
     ORDER BY p.id FOR UPDATE OF p, i`,
    [customer, ids]
  );

  return rows;
}

export async function saveOrder(db, customer, info, rows) {
  const items = rows.map(r => ({
    sku: r.id,
    qty: r.quantity
  }));

  const result = await db.query(
    'SELECT public.place_order($1,$2,$3,$4,$5::jsonb,$6) AS id',
    [
      customer,
      info.name,
      info.phone,
      info.address,
      JSON.stringify(items),
      info.notes || null
    ]
  );

  const removed = await db.query(
    `DELETE FROM cart_items
     WHERE customer_id = $1
     AND product_id = ANY($2::varchar[])`,
    [customer, rows.map(r => r.id)]
  );

  if (removed.rowCount !== rows.length) {
    throw new Error('Cart mismatch');
  }

  const order = await db.query(
    `SELECT id,
            total::float AS total,
            status,
            payment_method AS "paymentMethod",
            payment_status AS "paymentStatus"
     FROM orders
     WHERE id = $1 AND customer_id = $2`,
    [result.rows[0].id, customer]
  );

  if (!order.rowCount) {
    throw new Error('Missing order');
  }

  return order.rows[0];
}