import { login } from '../services/login.service.js';

export async function loginController(req, res, next) {
  try {
    const { status, message, data } = await login(req.body);

    res.set('Cache-Control', 'no-store');

    return res.status(status).json({
      success: status === 200,
      message,
      data
    });

  } catch (error) {
    console.error('Login failed:', error.code || error.name);

    return next(
      new Error('Không thể đăng nhập lúc này. Vui lòng thử lại sau.')
    );
  }
}