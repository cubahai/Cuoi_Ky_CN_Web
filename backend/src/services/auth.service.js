import bcrypt from 'bcryptjs';
import { AuthModel } from '../models/auth.model.js';

function registrationError(statusCode, message, field) {
  return Object.assign(new Error(message), {
    statusCode,
    field
  });
}

function validateRegistration(body) {
  const {
    name,
    email,
    phone,
    password,
    confirmPassword
  } = body ?? {};

  const fullName =
    typeof name === 'string' ? name.trim() : '';

  const normalizedEmail =
    typeof email === 'string'
      ? email.trim().toLowerCase()
      : '';

  const phoneNumber =
    typeof phone === 'string' ? phone.trim() : '';

  if (
    [...fullName].length < 2 ||
    [...fullName].length > 150 ||
    fullName.includes('\0')
  ) {
    throw registrationError(
      400,
      'Họ và tên phải từ 2 đến 150 ký tự.',
      'name'
    );
  }

  const emailPattern = /^[a-z0-9_%+'-]+(?:\.[a-z0-9_%+'-]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/;

  if (
    normalizedEmail.length > 150 ||
    !emailPattern.test(normalizedEmail)
  ) {
    throw registrationError(
      400,
      'Email không hợp lệ hoặc vượt quá 150 ký tự.',
      'email'
    );
  }

  if (!/^0[0-9]{9}$/.test(phoneNumber)) {
    throw registrationError(
      400,
      'Số điện thoại phải có 10 chữ số và bắt đầu bằng 0.',
      'phone'
    );
  }

  // Giữ nguyên mật khẩu, kể cả khoảng trắng ở đầu và cuối.
  if (
    typeof password !== 'string' ||
    !password.trim() ||
    [...password].length < 6
  ) {
    throw registrationError(
      400,
      'Mật khẩu phải có ít nhất 6 ký tự và không được chỉ gồm khoảng trắng.',
      'password'
    );
  }

  if (bcrypt.truncates(password)) {
    throw registrationError(
      400,
      'Mật khẩu vượt quá giới hạn 72 byte UTF-8 của bcrypt.',
      'password'
    );
  }

  if (password !== confirmPassword) {
    throw registrationError(
      400,
      'Xác nhận mật khẩu không khớp.',
      'confirmPassword'
    );
  }

  return {
    name: fullName,
    email: normalizedEmail,
    phone: phoneNumber,
    password
  };
}

export const AuthService = {
  async register(body) {
    const {
      name,
      email,
      phone,
      password
    } = validateRegistration(body);

    const passwordHash = await bcrypt.hash(password, 12);

    try {
      return await AuthModel.createUser({
        name,
        email,
        phone,
        passwordHash
      });
    } catch (error) {
      // Dùng ràng buộc UNIQUE để xử lý cả hai
      // yêu cầu đăng ký đồng thời.
      const emailConstraints = [
        'customers_email_key',
        'customers_email_ci',
        'users_email_ci'
      ];

      if (
        error.code === '23505' &&
        emailConstraints.includes(error.constraint)
      ) {
        throw registrationError(
          409,
          'Email đã được sử dụng.',
          'email'
        );
      }

      throw error;
    }
  },
};