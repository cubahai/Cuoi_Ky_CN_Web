import {
  changePassword
} from '../services/password.service.js';

export async function passwordController(
  req,
  res,
  next
) {
  res.set('Cache-Control', 'no-store');

  try {

    // Lấy token từ Authorization Header
    const header = req.get('Authorization') || '';

    const token =
      /^Bearer +([a-f0-9]{64})$/i.exec(header)?.[1];

    // Gọi Service xử lý đổi mật khẩu
    const {
      status,
      message
    } = await changePassword(token, req.body);

    // Trả kết quả cho Frontend
    return res.status(status).json({
      success: status === 200,
      message
    });

  } catch (error) {

    console.error(
      'Password update failed:',
      error.code || error.name
    );

    return next(
      new Error(
        'Không thể đổi mật khẩu lúc này. Vui lòng thử lại sau.'
      )
    );
  }
}