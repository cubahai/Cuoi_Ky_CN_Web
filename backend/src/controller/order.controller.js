import {
  getSession
} from '../services/login.service.js';

import {
  placeOrder,
  OrderError
} from '../services/order.service.js';

import {
  purchases
} from '../services/purchase.service.js';

export function orderController(action) {
  return async (req, res) => {
    res.set('Cache-Control', 'no-store');

    const match = /^Bearer +([a-f0-9]{64})$/i.exec(
      req.get('Authorization') || ''
    );

    const session = match && getSession(match[1]);

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Vui lòng đăng nhập lại.'
      });
    }

    try {
      const create = action === 'checkout';

      const data = create
        ? await placeOrder(session.id, req.body)
        : await purchases(
            session.id,
            action,
            req.params.id
          );

      return res.status(create ? 201 : 200).json({
        success: true,
        data
      });

    } catch (e) {
      if (e instanceof OrderError) {
        return res.status(e.status).json({
          success: false,
          message: e.message
        });
      }

      console.error(
        'Order:',
        e.code || e.name
      );

      return res.status(500).json({
        success: false,
        message: 'Không thể xử lý đơn hàng.'
      });
    }
  };
}

export const checkout = orderController('checkout');