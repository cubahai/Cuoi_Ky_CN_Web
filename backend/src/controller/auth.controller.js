import { AuthService } from '../services/auth.service.js';

export const AuthController = {
  async register(req, res, next) {
    try {
      const user = await AuthService.register(req.body);

      return res.status(201).json({
        success: true,
        data: user,
        message: 'Đăng ký tài khoản thành công.',
      });
    } catch (error) {
      if (
        error.field &&
        [400, 409].includes(error.statusCode)
      ) {
        return res.status(error.statusCode).json({
          success: false,
          field: error.field,
          message: error.message,
        });
      }

      console.error(
        'Registration failed:',
        error.code || error.name
      );

      return next(
        new Error(
          'Không thể tạo tài khoản lúc này. Vui lòng thử lại sau.'
        )
      );
    }
  },
};