import {
  withCart
} from '../models/cart.model.js';

import {
  OrderError
} from './order.service.js';

import {
  readOrders,
  cancelOrder,
  receiveOrder
} from '../models/purchase.model.js';

export async function purchases(userId, action, id) {
  if (
    action !== 'list' &&
    (
      !id ||
      id.length > 50 ||
      id.includes('\0')
    )
  ) {
    throw new OrderError(
      400,
      'Mã đơn hàng không hợp lệ.'
    );
  }

  const data = await withCart(
    userId,
    async (db, customer) => {

      // Danh sách đơn hàng
      if (action === 'list') {
        return readOrders(db, customer);
      }

      // Kiểm tra đơn hàng thuộc tài khoản hiện tại
      const [order] = await readOrders(
        db,
        customer,
        id
      );

      if (!order) {
        throw new OrderError(
          404,
          'Không tìm thấy đơn hàng.'
        );
      }

      // Chi tiết đơn hàng
      if (action === 'detail') {
        return order;
      }

      // Hủy hoặc xác nhận nhận hàng
      const ok = action === 'cancel'
        ? await cancelOrder(db, customer, id)
        : action === 'receive' &&
          await receiveOrder(db, customer, id);

      if (!ok) {
        throw new OrderError(
          409,
          'Trạng thái đơn không cho phép thao tác này.'
        );
      }

      // Lấy dữ liệu mới sau khi cập nhật
      const [updated] = await readOrders(
        db,
        customer,
        id
      );

      return updated;
    }
  );

  if (!data) {
    throw new OrderError(
      403,
      'Tài khoản không thể truy cập đơn hàng.'
    );
  }

  return data;
}