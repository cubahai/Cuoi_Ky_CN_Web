import { randomBytes } from 'node:crypto';

import bcrypt from 'bcryptjs';

import {
  findByEmail
} from '../models/login.model.js';

import {
  getPasswordHash
} from '../models/password.model.js';

// Danh sách phiên đăng nhập
const sessions = new Map();

// Thời gian đăng nhập 2 giờ
const lifetime = 2 * 60 * 60 * 1000;

const dummyHash = bcrypt.hashSync(
  randomBytes(32).toString('hex'),
  12
);

// Kiểm tra phiên đăng nhập
export function getSession(token) {
  const session = sessions.get(token);

  if (
    session &&
    session.expiresAt > Date.now()
  ) {
    return session;
  }

  sessions.delete(token);

  return null;
}

// Tự động xóa phiên hết hạn
setInterval(() => {
  for (const token of sessions.keys()) {
    getSession(token);
  }
}, 60000).unref();

// Xử lý đăng nhập
export async function login(body) {
  const { email, password } = body ?? {};

  // Kiểm tra dữ liệu đầu vào
  if (
    typeof email !== 'string' ||
    !email.trim() ||
    email.trim().length > 150 ||
    typeof password !== 'string' ||
    !password.trim() ||
    bcrypt.truncates(password)
  ) {
    return {
      status: 400,
      message: 'Vui lòng nhập email và mật khẩu hợp lệ.'
    };
  }

  // Tìm tài khoản theo email
  const account = await findByEmail(
    email.trim()
  );

  // Kiểm tra mật khẩu
  const valid = await bcrypt.compare(
    password,
    account?.password_hash ?? dummyHash
  );

  if (!account || !valid) {
    return {
      status: 401,
      message: 'Email hoặc mật khẩu không đúng.'
    };
  }

  // Kiểm tra tài khoản bị khóa
  if (
    account.role === 'user' &&
    account.status !== 'active'
  ) {
    return {
      status: 403,
      message: 'Tài khoản đã bị khóa.'
    };
  }

  const {
    id,
    customerId,
    role,
    name
  } = account;

  // Kiểm tra mật khẩu có bị thay đổi
  // trong lúc xử lý đăng nhập hay không
  if (
    role === 'user' &&
    (await getPasswordHash(id)) !== account.password_hash
  ) {
    return {
      status: 401,
      message:
        'Thông tin tài khoản đã thay đổi. Vui lòng đăng nhập lại.'
    };
  }

  const user = {
    id,
    customerId,
    email: account.email,
    name,
    role
  };

  // Tạo token đăng nhập
  const token = randomBytes(32).toString('hex');

  const expiresAt = Date.now() + lifetime;

  sessions.set(token, {
    id,
    expiresAt
  });

  return {
    status: 200,
    message: 'Đăng nhập thành công.',
    data: {
      user,
      token,
      expiresAt
    }
  };
}

// Đăng xuất phiên hiện tại
export function logout(token) {
  sessions.delete(token);
}

// Đăng xuất tất cả phiên của một tài khoản
export function logoutAll(userId) {
  for (const [token, session] of sessions) {

    if (session.id === userId) {
      sessions.delete(token);
    }

  }
}