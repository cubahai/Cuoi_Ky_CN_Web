import {
  Component,
  inject,
  signal
} from '@angular/core';

import {
  PurchasesComponent
} from './purchases.component';

import { FormsModule } from '@angular/forms';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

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
  AuthService,
  type Profile
} from '../../../core/services/auth.service';

type Changes = Partial<Omit<Profile, 'email'>>;

@Component({
  selector: 'app-profile',
  standalone: true,

  imports: [
    FormsModule,
    RouterLink,
    PurchasesComponent
  ],

  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',

  styles: [`
    nav button:not(:disabled) {
      cursor: pointer;
    }

    nav button[aria-current="page"] {
      background: #eff6ff;
      color: #1d4ed8;
      font-weight: 600;
    }
  `]
})
export class ProfileComponent {
  readonly auth = inject(AuthService);

  private readonly router = inject(Router);

  readonly info = signal<Profile | null>(null);

  readonly editing = signal(false);
  readonly busy = signal(false);

  readonly error = signal('');
  readonly message = signal('');

  draft = {
    name: '',
    phone: '',
    address: ''
  };

  readonly tab = signal('');

  readonly passwordMode = signal(false);

  password = {
    current: '',
    next: '',
    confirm: ''
  };

  constructor() {
    inject(ActivatedRoute).fragment
      .pipe(takeUntilDestroyed())
      .subscribe(fragment => {

        this.tab.set(
          fragment === 'orders' ||
          fragment === 'history'
            ? fragment
            : ''
        );

        this.select(fragment === 'password');
      });
  }

  switchMode(passwordMode: boolean) {
    if (this.busy()) return;

    this.select(passwordMode);

    void this.router.navigate(
      ['/profile'],
      {
        fragment: passwordMode
          ? 'password'
          : undefined,

        replaceUrl: true
      }
    );
  }

  private select(passwordMode: boolean) {
    if (this.busy()) return;

    this.password = {
      current: '',
      next: '',
      confirm: ''
    };

    this.cancel();

    this.message.set('');
    this.passwordMode.set(passwordMode);
  }

  changePassword() {
    if (this.busy()) return;

    const {
      current,
      next,
      confirm
    } = this.password;

    if (
      !current.trim() ||
      !next.trim() ||
      !confirm
    ) {
      this.error.set(
        'Vui lòng nhập đủ ba trường mật khẩu.'
      );

      return;
    }

    if ([...next].length < 6) {
      this.error.set(
        'Mật khẩu mới phải có ít nhất 6 ký tự.'
      );

      return;
    }

    if (new TextEncoder().encode(next).length > 72) {
      this.error.set(
        'Mật khẩu mới vượt quá 72 byte UTF-8.'
      );

      return;
    }

    if (next === current) {
      this.error.set(
        'Mật khẩu mới phải khác mật khẩu hiện tại.'
      );

      return;
    }

    if (next !== confirm) {
      this.error.set(
        'Xác nhận mật khẩu mới không khớp.'
      );

      return;
    }

    this.error.set('');
    this.busy.set(true);

    this.auth.changePassword(
      current,
      next,
      confirm
    )
      .pipe(
        finalize(() => this.busy.set(false))
      )
      .subscribe({
        next: result => {
          this.password = {
            current: '',
            next: '',
            confirm: ''
          };

          this.info.set(null);

          this.message.set(result.message);
        },

        error: (err: HttpErrorResponse) => {
          if (
            err.status === 401 ||
            err.status === 403
          ) {
            this.password = {
              current: '',
              next: '',
              confirm: ''
            };

            this.info.set(null);
          }

          this.error.set(
            err.error?.message ||
            'Chưa xác nhận được kết quả. Vui lòng kiểm tra kết nối.'
          );
        }
      });
  }

  ngOnInit() {
    this.request();
  }

  edit(p: Profile) {
    this.draft = {
      name: p.name,
      phone: p.phone,
      address: p.address ?? ''
    };

    this.message.set('');
    this.error.set('');
    this.editing.set(true);
  }

  cancel() {
    this.error.set('');
    this.editing.set(false);
  }

  logout() {
    this.auth.logout();

    void this.router.navigateByUrl(
      '/',
      {
        replaceUrl: true
      }
    );
  }

  submit() {
    const p = this.info();

    if (!p || this.busy()) return;

    const name = this.draft.name.trim();
    const phone = this.draft.phone.trim();
    const address = this.draft.address.trim();

    if (
      [...name].length < 2 ||
      [...name].length > 150
    ) {
      this.error.set(
        'Họ và tên phải từ 2 đến 150 ký tự.'
      );

      return;
    }

    if (!/^0[0-9]{9}$/.test(phone)) {
      this.error.set(
        'Số điện thoại phải có 10 chữ số và bắt đầu bằng 0.'
      );

      return;
    }

    const changes: Changes = {};

    if (name !== p.name) {
      changes.name = name;
    }

    if (phone !== p.phone) {
      changes.phone = phone;
    }

    if (address !== (p.address ?? '')) {
      changes.address = address;
    }

    if (!Object.keys(changes).length) {
      this.cancel();

      this.message.set(
        'Thông tin không thay đổi.'
      );

      return;
    }

    this.request(changes);
  }

  request(changes?: Changes) {
    if (this.busy()) return;

    this.busy.set(true);
    this.error.set('');
    this.message.set('');

    this.auth.profile(changes)
      .pipe(
        finalize(() => this.busy.set(false))
      )
      .subscribe({
        next: ({ data }) => {
          this.info.set(data);
          this.editing.set(false);

          if (changes) {
            this.message.set(
              'Đã lưu thông tin cá nhân.'
            );
          }
        },

        error: (err: HttpErrorResponse) => {
          if (err.status === 401) {
            void this.router.navigateByUrl(
              '/login',
              {
                replaceUrl: true
              }
            );

            return;
          }

          if (err.status === 403) {
            this.info.set(null);
          }

          this.error.set(
            err.error?.message ||
            'Không kết nối được máy chủ. Vui lòng thử lại.'
          );
        }
      });
  }
}