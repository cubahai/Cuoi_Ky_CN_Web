import {
  Component,
  inject,
  signal
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import {
  HttpErrorResponse
} from '@angular/common/http';

import { finalize } from 'rxjs';

import {
  AuthService
} from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink
  ],
  templateUrl: './login.component.html',
  styleUrl: '../register/register.component.css',
})
export class LoginComponent {

  private readonly auth = inject(AuthService);

  private readonly router = inject(Router);

  private readonly route = inject(ActivatedRoute);

  email = '';

  password = '';

  readonly visible = signal(false);

  readonly busy = signal(false);

  readonly error = signal('');

  submit(): void {

    if (this.busy()) {
      return;
    }

    if (
      !this.email.trim() ||
      !this.password.trim()
    ) {

      this.error.set(
        'Vui lòng nhập email và mật khẩu.'
      );

      return;
    }

    this.error.set('');

    this.busy.set(true);

    this.auth.login(
      this.email.trim(),
      this.password
    )
      .pipe(
        finalize(() => {
          this.busy.set(false);
        })
      )
      .subscribe({

        next: ({ data }) => {

          this.password = '';

          // Lấy trang trước khi đăng nhập
          const back =
            this.route.snapshot.queryParamMap.get(
              'returnUrl'
            ) || '/';

          // Chỉ cho phép quay về các trang khách hàng
          const safe =
            /^\/(products(\/[^/?#]+)?|profile|checkout)?([?#].*)?$/.test(back)
              ? back
              : '/';

          // Giữ nguyên điều hướng tài khoản Admin
          const path =
            data.user.role === 'admin'
              ? '/admin/dashboard'
              : safe;

          void this.router.navigateByUrl(
            path,
            {
              replaceUrl: true
            }
          );

        },

        error: (err: HttpErrorResponse) => {

          if (err.status === 0) {

            this.error.set(
              'Không kết nối được Backend ở cổng 5000.'
            );

          } else if (
            [400, 401, 403].includes(err.status) &&
            err.error?.message
          ) {

            this.error.set(
              err.error.message
            );

          } else {

            this.error.set(
              'Chưa thể đăng nhập. Vui lòng thử lại.'
            );

          }

        }

      });

  }

}