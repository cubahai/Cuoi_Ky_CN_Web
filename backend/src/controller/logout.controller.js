import { logout } from '../services/login.service.js';

export function logoutController(req, res) {
  // Lấy token từ Authorization Header
  const header = req.get('Authorization') || '';

  const match = /^Bearer +([a-f0-9]{64})$/i.exec(header);

  res.set('Cache-Control', 'no-store');

  // Kiểm tra định dạng token
  if (!match) {
    return res.status(401).json({
      success: false,
      message: 'Thiếu token hoặc token không đúng định dạng.'
    });
  }

  // Xóa phiên đăng nhập
  logout(match[1]);

  return res.status(200).json({
    success: true,
    message: 'Đăng xuất thành công.'
  });
}