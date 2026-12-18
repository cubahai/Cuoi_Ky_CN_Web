import {
  getProfile,
  updateProfile
} from '../models/profile.model.js';

export class ProfileError extends Error {}

// Xử lý thông tin cá nhân
export async function profile(userId, body) {

  // Nếu không có dữ liệu cập nhật thì lấy thông tin
  if (body === undefined) {
    return getProfile(userId);
  }

  const keys = Object.keys(body);

  // Chỉ cho phép cập nhật các trường hợp lệ
  if (
    !keys.length ||
    keys.some(
      key => !['name', 'phone', 'address'].includes(key)
    )
  ) {
    throw new ProfileError(
      'Chỉ được cập nhật họ tên, số điện thoại và địa chỉ.'
    );
  }

  const { name, phone, address } = body;

  // Kiểm tra họ và tên
  if (
    name !== undefined &&
    (
      typeof name !== 'string' ||
      name.includes('\0') ||
      [...name.trim()].length < 2 ||
      [...name.trim()].length > 150
    )
  ) {
    throw new ProfileError(
      'Họ và tên phải từ 2 đến 150 ký tự.'
    );
  }

  // Kiểm tra số điện thoại
  if (
    phone !== undefined &&
    (
      typeof phone !== 'string' ||
      !/^0[0-9]{9}$/.test(phone.trim())
    )
  ) {
    throw new ProfileError(
      'Số điện thoại phải có 10 chữ số và bắt đầu bằng 0.'
    );
  }

  // Kiểm tra địa chỉ
  if (
    address != null &&
    (
      typeof address !== 'string' ||
      address.includes('\0')
    )
  ) {
    throw new ProfileError(
      'Địa chỉ không hợp lệ.'
    );
  }

  // Cập nhật thông tin vào Database
  return updateProfile(
    userId,
    name?.trim(),
    phone?.trim(),
    address === null ? '' : address?.trim()
  );
}