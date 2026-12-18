import { Router } from 'express';

import {
  checkout,
  orderController
} from '../controller/order.controller.js';

const router = Router();

// Đặt hàng
router.post('/', checkout);

// Danh sách đơn hàng
router.get('/', orderController('list'));

// Chi tiết đơn hàng
router.get('/:id', orderController('detail'));

// Hủy đơn hàng
router.patch('/:id/cancel', orderController('cancel'));

// Xác nhận đã nhận hàng
router.patch('/:id/receive', orderController('receive'));

export default router;