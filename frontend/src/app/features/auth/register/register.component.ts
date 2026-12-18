import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { AuthService, type RegisterRequest } from '../../../core/services/auth.service';

type Field = keyof RegisterRequest;
type Errors = Partial<Record<Field, string>>;

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  readonly fields = [
    { key: 'name', label: 'Họ và tên', type: 'text', autofill: 'name' },
    { key: 'email', label: 'Email', type: 'email', autofill: 'email' },
    { key: 'phone', label: 'Số điện thoại', type: 'tel', autofill: 'tel' },
    { key: 'password', label: 'Mật khẩu', type: 'password', autofill: 'new-password' },
    { key: 'confirmPassword', label: 'Xác nhận mật khẩu', type: 'password', autofill: 'new-password' },
  ] as const;

  data: RegisterRequest = { name: '', email: '', phone: '', password: '', confirmPassword: '' };
  readonly visible = signal<Partial<Record<Field, boolean>>>({});
  readonly errors = signal<Errors>({});
  readonly busy = signal(false);
  readonly message = signal('');
  readonly registeredEmail = signal('');

  toggle(key: Field) {
    this.visible.update(state => ({ ...state, [key]: !state[key] }));
  }

  change(key: Field, value: string) {
    this.data[key] = value;
    this.message.set('');
    if (this.errors()[key]) this.check(key);
    if (key === 'password' && this.data.confirmPassword) this.check('confirmPassword');
  }

  check(key: Field) {
    const value = this.data[key];
    let error = '';
    if (!value.trim()) error = 'Vui lòng điền trường này.';
    else if (key === 'name' && ([...value.trim()].length < 2 || [...value.trim()].length > 150))
      error = 'Họ và tên phải từ 2 đến 150 ký tự.';
    else if (key === 'email' && (value.trim().length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())))
      error = 'Vui lòng nhập email hợp lệ.';
    else if (key === 'phone' && !/^0\d{9}$/.test(value.trim()))
      error = 'Nhập 10 chữ số, bắt đầu bằng 0.';
    else if (key === 'password' && [...value].length < 6)
      error = 'Mật khẩu phải có ít nhất 6 ký tự.';
    else if (key === 'password' && new TextEncoder().encode(value).length > 72)
      error = 'Mật khẩu vượt quá 72 byte UTF-8. Hãy dùng mật khẩu ngắn hơn.';
    else if (key === 'confirmPassword' && value !== this.data.password)
      error = 'Xác nhận mật khẩu không khớp.';
    this.errors.update(old => ({ ...old, [key]: error }));
  }

  submit() {
    if (this.busy() || this.registeredEmail()) return;
    this.fields.forEach(field => this.check(field.key));
    const invalid = this.fields.find(field => this.errors()[field.key]);
    if (invalid) {
      document.getElementById(invalid.key)?.focus();
      return;
    }

    this.message.set('');
    this.busy.set(true);
    this.auth.register(this.data).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: response => {
        this.data.password = '';
        this.data.confirmPassword = '';
        this.registeredEmail.set(response.data.email);
      },
      error: (err: HttpErrorResponse) => {
        const field = this.fields.find(item => item.key === err.error?.field);
        if (field && (err.status === 400 || err.status === 409)) {
          this.errors.update(old => ({ ...old, [field.key]: err.error.message }));
        } else {
          this.message.set(err.status === 0
            ? 'Không kết nối được máy chủ. Hãy kiểm tra Backend ở cổng 5000.'
            : 'Chưa thể đăng ký. Vui lòng thử lại sau.');
        }
      },
    });
  }
}
