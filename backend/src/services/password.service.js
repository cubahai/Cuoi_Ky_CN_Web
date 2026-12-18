import bcrypt from 'bcryptjs';

import {
  getSession,
  logoutAll
} from './login.service.js';

import {
  getPasswordHash,
  replacePassword
} from '../models/password.model.js';

// Xử lý đổi mật khẩu
export async function changePassword(token, body) {

  // Kiểm tra phiên đăng nhập
  const session = getSession(token);

  const unauthorized = {
    status: 401,
    message: 'Vui lòng đăng nhập lại.'
  };

  if (!session) {
    return unauthorized;
  }

  const {
    currentPassword,
    newPassword,
    confirmPassword
  } = body ?? {};

  // Kiểm tra mật khẩu hiện tại
  if (
    typeof currentPassword !== 'string' ||
    !currentPassword.trim() ||
    bcrypt.truncates(currentPassword)
  ) {
    return {
      status: 400,
      message:
        'Vui lòng nhập mật khẩu hiện tại hợp lệ.'
    };
  }

  // Kiểm tra độ dài mật khẩu mới
  if (
    typeof newPassword !== 'string' ||
    !newPassword.trim() ||
    [...newPassword].length < 6
  ) {
    return {
      status: 400,
      message:
        'Mật khẩu mới phải có ít nhất 6 ký tự và không được chỉ gồm khoảng trắng.'
    };
  }

  // Kiểm tra giới hạn của bcrypt
  if (bcrypt.truncates(newPassword)) {
    return {
      status: 400,
      message:
        'Mật khẩu mới vượt quá 72 byte UTF-8.'
    };
  }

  // Kiểm tra xác nhận mật khẩu
  if (newPassword !== confirmPassword) {
    return {
      status: 400,
      message:
        'Xác nhận mật khẩu mới không khớp.'
    };
  }

  // Lấy mật khẩu hiện tại từ Database
  const oldHash = await getPasswordHash(
    session.id
  );

  if (!oldHash) {
    return {
      status: 403,
      message:
        'Chỉ tài khoản khách hàng đang hoạt động mới được đổi mật khẩu.'
    };
  }

  // So sánh mật khẩu hiện tại
  const validPassword = await bcrypt.compare(
    currentPassword,
    oldHash
  );

  if (!validPassword) {
    return {
      status: 400,
      message: 'Mật khẩu hiện tại không đúng.'
    };
  }

  // Không cho phép sử dụng lại mật khẩu hiện tại
  if (currentPassword === newPassword) {
    return {
      status: 400,
      message:
        'Mật khẩu mới phải khác mật khẩu hiện tại.'
    };
  }

  // Băm mật khẩu mới
  const newHash = await bcrypt.hash(
    newPassword,
    12
  );

  // Kiểm tra lại phiên trước khi cập nhật
  if (!getSession(token)) {
    return unauthorized;
  }

  // Cập nhật mật khẩu vào Database
  const updated = await replacePassword(
    session.id,
    oldHash,
    newHash
  );

  if (!updated) {
    return {
      status: 409,
      message:
        'Thông tin tài khoản đã thay đổi. Vui lòng thử lại.'
    };
  }

  // Thu hồi tất cả phiên đăng nhập
  logoutAll(session.id);

  return {
    status: 200,
    message:
      'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.'
  };
}