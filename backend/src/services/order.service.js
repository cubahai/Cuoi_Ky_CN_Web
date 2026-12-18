import { withCart } from '../models/cart.model.js';
import { lockItems, saveOrder } from '../models/order.model.js';

export class OrderError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const clean = v =>
  typeof v === 'string' && !v.includes('\0')
    ? v.trim()
    : '';

export async function placeOrder(userId, body) {
  const {
    name,
    phone,
    address,
    notes = '',
    items,
    paymentMethod
  } = body ?? {};

  const info = {
    name: clean(name),
    phone: clean(phone),
    address: clean(address),
    notes: clean(notes)
  };

  if (
    !info.name ||
    [...info.name].length > 150 ||
    !/^0\d{9}$/.test(info.phone) ||
    !info.address ||
    typeof notes !== 'string' ||
    notes.includes('\0')
  ) {
    throw new OrderError(
      400,
      'Vui lòng kiểm tra thông tin người nhận.'
    );
  }

  if (
    paymentMethod !== 'COD' ||
    !Array.isArray(items) ||
    !items.length
  ) {
    throw new OrderError(
      400,
      'Cần chọn sản phẩm và thanh toán COD.'
    );
  }

  const selected = new Map();

  for (const item of items) {
    const id = clean(item?.productId);

    if (
      !id ||
      id.length > 50 ||
      selected.has(id) ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      !Number.isFinite(item.price) ||
      item.price < 0
    ) {
      throw new OrderError(
        400,
        'Danh sách sản phẩm không hợp lệ.'
      );
    }

    selected.set(id, item);
  }

  const order = await withCart(
    userId,
    async (db, customer) => {
      const rows = await lockItems(
        db,
        customer,
        [...selected.keys()]
      );

      if (
        rows.length !== selected.size ||
        rows.some(r =>
          r.status !== 'active' ||
          r.stock < r.quantity ||
          r.quantity !== selected.get(r.id).quantity ||
          r.price !== selected.get(r.id).price
        )
      ) {
        throw new OrderError(
          409,
          'Giỏ hàng, giá hoặc tồn kho đã thay đổi. Hãy kiểm tra lại giỏ hàng.'
        );
      }

      return saveOrder(db, customer, info, rows);
    }
  );

  if (!order) {
    throw new OrderError(
      403,
      'Tài khoản không thể đặt hàng.'
    );
  }

  return order;
}