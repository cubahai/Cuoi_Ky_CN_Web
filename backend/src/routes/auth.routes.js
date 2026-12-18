import { Router, json } from 'express';

import {
  AuthController
} from '../controller/auth.controller.js';

import {
  loginController
} from '../controller/login.controller.js';

import {
  logoutController
} from '../controller/logout.controller.js';

import {
  profileController
} from '../controller/profile.controller.js';

import {
  passwordController
} from '../controller/password.controller.js';

const router = Router();

// Xử lý lỗi dữ liệu JSON
function jsonError(error, req, res, next) {
  if (
    error.type === 'entity.parse.failed' ||
    error.type === 'entity.too.large'
  ) {
    return res.status(error.status).json({
      success: false,
      message: error.status === 413
        ? 'Dữ liệu quá lớn.'
        : 'Dữ liệu JSON không hợp lệ.'
    });
  }

  return next(error);
}

// Đăng ký tài khoản
router.post(
  '/register',
  json(),
  AuthController.register,
  jsonError
);

// Đăng nhập
router.post(
  '/login',
  json(),
  loginController,
  jsonError
);

// Đăng xuất
router.post(
  '/logout',
  logoutController
);

// Xem thông tin cá nhân
router.get(
  '/profile',
  profileController
);

// Cập nhật thông tin cá nhân
router.patch(
  '/profile',
  json(),
  profileController,
  jsonError
);

// Đổi mật khẩu
router.patch(
  '/change-password',
  json(),
  passwordController,
  jsonError
);

export default router;