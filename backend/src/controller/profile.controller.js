import { getSession } from '../services/login.service.js';

import {
  profile,
  ProfileError
} from '../services/profile.service.js';

export async function profileController(req, res, next) {
  res.set('Cache-Control', 'no-store');

  // Lấy token từ Authorization Header
  const header = req.get('Authorization') || '';

  const match = /^Bearer +([a-f0-9]{64})$/i.exec(header);

  // Kiểm tra phiên đăng nhập
  const session = match && getSession(match[1]);

  if (!session) {
    return res.status(401).json({
      success: false,
      message: 'Vui lòng đăng nhập lại.'
    });
  }

  try {
    // Phân biệt xem và cập nhật thông tin
    const editing = req.method === 'PATCH';

    const data = await profile(
      session.id,
      editing ? (req.body ?? {}) : undefined
    );

    // Kiểm tra quyền truy cập
    if (!data) {
      return res.status(403).json({
        success: false,
        message:
          'Tài khoản bị khóa hoặc không có quyền truy cập hồ sơ khách hàng.'
      });
    }

    // Trả kết quả
    return res.status(200).json({
      success: true,
      message: editing
        ? 'Cập nhật thông tin thành công.'
        : 'Đã lấy thông tin cá nhân.',
      data
    });

  } catch (error) {

    // Lỗi dữ liệu đầu vào
    if (error instanceof ProfileError) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    // Lỗi hệ thống
    console.error(
      'Profile error:',
      error.code || error.name
    );

    return next(
      new Error(
        'Không thể xử lý thông tin cá nhân lúc này.'
      )
    );
  }
}