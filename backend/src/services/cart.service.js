import {
  withCart,
  readCart,
  getStock,
  saveItem,
  deleteItems
} from '../models/cart.model.js';

// Lỗi nghiệp vụ giỏ hàng
export class CartError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Xử lý các chức năng giỏ hàng
export async function cart(
  userId,
  action,
  id,
  body = {}
) {
  const adding = action === 'add';

  const writing =
    adding || action === 'update';

  const productId =
    adding ? body?.productId : id;

  // Kiểm tra mã sản phẩm
  if (writing || action === 'remove') {
    if (
      typeof productId !== 'string' ||
      !productId.trim() ||
      productId.includes('\0') ||
      [...productId].length > 50
    ) {
      throw new CartError(
        400,
        'Mã sản phẩm không hợp lệ.'
      );
    }
  }

  // Mặc định thêm 1 sản phẩm
  const quantity =
    adding && body.quantity === undefined
      ? 1
      : body.quantity;

  // Kiểm tra dữ liệu gửi lên
  if (writing) {
    const allowed = adding
      ? ['productId', 'quantity']
      : ['quantity'];

    if (
      Object.keys(body).some(
        key => !allowed.includes(key)
      ) ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > 2147483647
    ) {
      throw new CartError(
        400,
        'Dữ liệu không hợp lệ. Số lượng phải là số nguyên dương.'
      );
    }
  }

  // Thực hiện thao tác trên giỏ hàng
  const items = await withCart(
    userId,
    async (db, customerId) => {

      // Thêm hoặc cập nhật sản phẩm
      if (writing) {
        const p = await getStock(
          db,
          customerId,
          productId
        );

        // Sản phẩm không tồn tại
        if (
          !p ||
          (!adding && p.quantity == null)
        ) {
          throw new CartError(
            404,
            'Không tìm thấy sản phẩm.'
          );
        }

        // Tính số lượng mới
        const next = adding
          ? (p.quantity ?? 0) + quantity
          : quantity;

        // Kiểm tra trạng thái sản phẩm
        if (
          p.status !== 'active' ||
          p.stock < 1
        ) {
          throw new CartError(
            409,
            'Sản phẩm hiện không còn bán hoặc đã hết hàng.'
          );
        }

        // Kiểm tra số lượng tồn kho
        if (next > p.stock) {
          throw new CartError(
            409,
            'Số lượng vượt quá tồn kho. Hiện còn ' +
              p.stock +
              ' sản phẩm.'
          );
        }

        // Lưu vào database
        await saveItem(
          db,
          customerId,
          productId,
          next
        );

      } else if (
        action === 'remove' ||
        action === 'clear'
      ) {

        // Xóa một sản phẩm hoặc toàn bộ giỏ hàng
        await deleteItems(
          db,
          customerId,
          action === 'clear'
            ? null
            : productId
        );
      }

      // Trả về giỏ hàng mới nhất
      return readCart(db, customerId);
    }
  );

  // Tài khoản không hợp lệ hoặc bị khóa
  if (!items) {
    throw new CartError(
      403,
      'Tài khoản không có quyền sử dụng giỏ hàng.'
    );
  }

  return items;
}