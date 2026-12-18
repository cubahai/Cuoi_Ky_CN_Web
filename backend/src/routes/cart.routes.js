import { Router } from 'express';

import {
  cartController
} from '../controller/cart.controller.js';

const router = Router();

// Lấy giỏ hàng cá nhân
router.get(
  '/',
  cartController('list')
);

// Thêm sản phẩm vào giỏ hàng
router.post(
  '/items',
  cartController('add')
);

// Cập nhật số lượng sản phẩm
router.patch(
  '/items/:productId',
  cartController('update')
);

// Xóa một sản phẩm
router.delete(
  '/items/:productId',
  cartController('remove')
);

// Xóa toàn bộ giỏ hàng
router.delete(
  '/',
  cartController('clear')
);

export default router;