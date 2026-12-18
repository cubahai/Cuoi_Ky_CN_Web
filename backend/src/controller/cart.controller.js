import { getSession } from '../services/login.service.js';

import {
  cart,
  CartError
} from '../services/cart.service.js';

export function cartController(action) {
  return async (req, res) => {

    // Không lưu cache dữ liệu giỏ hàng cá nhân
    res.set('Cache-Control', 'no-store');

    // Lấy token từ Authorization
    const match =
      /^Bearer +([a-f0-9]{64})$/i.exec(
        req.get('Authorization') || ''
      );

    // Kiểm tra phiên đăng nhập
    const session =
      match && getSession(match[1]);

    // Chưa đăng nhập hoặc phiên đã hết hạn
    if (!session) {
      return res.status(401).json({
        success: false,
        message:
          'Vui lòng đăng nhập để sử dụng giỏ hàng.'
      });
    }

    try {
      const data = await cart(
        session.id,
        action,
        req.params.productId,
        req.body ?? {}
      );

      return res.json({
        success: true,
        data
      });

    } catch (error) {

      // Lỗi nghiệp vụ
      if (error instanceof CartError) {
        return res.status(error.status).json({
          success: false,
          message: error.message
        });
      }

      // Lỗi hệ thống
      console.error(
        'Cart error:',
        error.code || error.name
      );

      return res.status(500).json({
        success: false,
        message:
          'Không thể xử lý giỏ hàng lúc này.'
      });
    }
  };
}