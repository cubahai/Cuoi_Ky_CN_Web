import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap, throwError } from 'rxjs';
import type { ApiResponse } from './product.services';

// Dữ liệu đăng ký
export interface RegisterRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

// Thông tin cá nhân
export interface Profile {
  name: string;
  email: string;
  phone: string;
  address: string | null;
}

// Kết quả đăng ký
interface RegisteredUser {
  customerId: string;
  email: string;
  role: 'user';
}

// Thông tin phiên đăng nhập
interface Session {
  token: string;
  expiresAt: number;
  user: {
    id: string;
    customerId: string | null;
    name: string | null;
    email: string;
    role: 'admin' | 'user';
  };
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly http = inject(HttpClient);

  private readonly key = 'pcmarket.session';

  private readonly state = signal<Session | null>(null);

  readonly session = this.state.asReadonly();

  readonly logoutWarning = signal('');

  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    try {
      const raw = sessionStorage.getItem(this.key);

      if (raw) {
        this.save(JSON.parse(raw));
      }
    } catch {
      this.state.set(null);
    }
  }

  // Đăng ký tài khoản
  register(data: RegisterRequest) {
    return this.http.post<ApiResponse<RegisteredUser>>(
      'http://localhost:5000/api/auth/register',
      data,
      { timeout: 15000 }
    );
  }

  // Đăng nhập
  login(email: string, password: string) {
    return this.http.post<ApiResponse<Session>>(
      'http://localhost:5000/api/auth/login',
      { email, password },
      { timeout: 15000 }
    ).pipe(
      tap(response => this.save(response.data))
    );
  }

  // Đăng xuất
  logout() {
    const token = this.state()?.token;

    this.clearSession();

    this.logoutWarning.set('');

    if (!token) {
      return;
    }

    this.http.post(
      'http://localhost:5000/api/auth/logout',
      {},
      {
        headers: {
          Authorization: 'Bearer ' + token
        },
        timeout: 5000
      }
    ).subscribe({
      error: () => {
        if (!this.state()) {
          this.logoutWarning.set(
            'Đã đăng xuất trên trình duyệt. Chưa xác nhận được việc thu hồi phiên trên máy chủ.'
          );
        }
      }
    });
  }

  // Xem và cập nhật thông tin cá nhân
  profile(changes?: Partial<Omit<Profile, 'email'>>) {
    const current = this.state();

    if (!current) {
      return throwError(() => ({
        status: 401
      }));
    }

    const url = 'http://localhost:5000/api/auth/profile';

    const options = {
      headers: {
        Authorization: 'Bearer ' + current.token
      },
      timeout: 15000
    };

    const request = changes
      ? this.http.patch<ApiResponse<Profile>>(
          url,
          changes,
          options
        )
      : this.http.get<ApiResponse<Profile>>(
          url,
          options
        );

    return request.pipe(
      tap({
        next: ({ data }) => {

          // Cập nhật tên hiển thị
          if (this.state()?.token === current.token) {
            this.save({
              ...current,
              user: {
                ...current.user,
                name: data.name
              }
            });
          }
        },

        error: err => {

          if (
            this.state()?.token === current.token &&
            (
              err.status === 401 ||
              (
                err.status === 403 &&
                current.user.role === 'user'
              )
            )
          ) {
            this.clearSession();
          }

        }
      })
    );
  }

  // Đổi mật khẩu
  changePassword(
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) {
    const token = this.state()?.token;

    // Kiểm tra đăng nhập
    if (!token) {
      return throwError(() => ({
        status: 401
      }));
    }

    // Xóa đúng phiên đang thực hiện đổi mật khẩu
    const clear = () => {
      if (this.state()?.token === token) {
        this.clearSession();
      }
    };

    // Gọi API đổi mật khẩu
    return this.http.patch<{
      success: boolean;
      message: string;
    }>(
      'http://localhost:5000/api/auth/change-password',
      {
        currentPassword,
        newPassword,
        confirmPassword
      },
      {
        headers: {
          Authorization: 'Bearer ' + token
        },
        timeout: 15000
      }
    ).pipe(
      tap({

        // Đổi mật khẩu thành công
        next: clear,

        // Phiên hết hạn hoặc tài khoản bị khóa
        error: err => {
          if (
            err.status === 401 ||
            err.status === 403
          ) {
            clear();
          }
        }

      })
    );
  }

  // Xóa phiên đăng nhập
  private clearSession() {
    clearTimeout(this.timer);

    this.state.set(null);

    try {
      sessionStorage.removeItem(this.key);
    } catch {
      // Trình duyệt đang chặn lưu trữ.
    }
  }

  // Lưu thông tin phiên đăng nhập
  private save(data: Session) {
    const delay = data.expiresAt - Date.now();

    if (
      !data.user?.email ||
      !data.token ||
      !(delay > 0)
    ) {
      this.clearSession();
      return;
    }

    clearTimeout(this.timer);

    this.logoutWarning.set('');

    this.state.set(data);

    // Tự động đăng xuất khi hết thời hạn
    this.timer = setTimeout(() => {
      this.clearSession();
    }, delay);

    try {
      sessionStorage.setItem(
        this.key,
        JSON.stringify(data)
      );
    } catch {
      // Vẫn sử dụng được phiên trong bộ nhớ
      // nếu trình duyệt chặn lưu trữ.
    }
  }
}