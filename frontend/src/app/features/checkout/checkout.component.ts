import {
  Component,
  computed,
  DestroyRef,
  inject,
  linkedSignal,
  signal
} from '@angular/core';

import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import { FormsModule } from '@angular/forms';

import {
  Router,
  RouterLink
} from '@angular/router';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
  finalize,
  firstValueFrom
} from 'rxjs';

import {
  AuthService
} from '../../core/services/auth.service';

import {
  CartService
} from '../../core/services/cart.service';

interface Receipt {
  id: string;
  total: number;
}

@Component({
  standalone: true,
  imports: [
    RouterLink,
    FormsModule
  ],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.css'
})
export class CheckoutComponent {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);

  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  readonly money = new Intl.NumberFormat('vi-VN');

  readonly loading = signal(false);
  readonly sending = signal(false);
  readonly error = signal('');

  readonly receipt = linkedSignal<Receipt | null>(() => {
    this.router.lastSuccessfulNavigation();

    return null;
  });

  readonly broken = signal(new Set<string>());

  email = '';

  form = {
    name: '',
    phone: '',
    address: '',
    notes: ''
  };

  submitted = false;

  // Lấy danh sách sản phẩm được chọn
  readonly lines = computed(() => {
    this.router.lastSuccessfulNavigation();

    const state = history.state;

    if (
      !Array.isArray(state?.ids) ||
      state.customer !== this.auth.session()?.user.customerId
    ) {
      return [];
    }

    const rows = this.cart.items().filter(
      i => state.ids.includes(i.product.id)
    );

    return rows.length === state.ids.length &&
      rows.every(i =>
        i.product.status === 'active' &&
        i.quantity <= i.product.stock
      )
      ? rows
      : [];
  });

  // Tính tổng tiền
  readonly total = computed(() =>
    this.lines().reduce(
      (sum, i) => sum + i.quantity * i.product.price,
      0
    )
  );

  ngOnInit() {
    this.loadProfile();
  }

  // Lấy thông tin mặc định từ tài khoản
  loadProfile() {
    const session = this.auth.session();

    if (
      session?.user.role !== 'user' ||
      this.loading()
    ) {
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.auth.profile().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: ({ data }) => {
        if (
          this.auth.session()?.token !== session.token
        ) {
          return;
        }

        this.email = data.email;

        this.form = {
          name: data.name,
          phone: data.phone,
          address: data.address?.trim() || '',
          notes: ''
        };
      },

      error: () => {
        this.error.set(
          'Chưa tải được thông tin tài khoản.'
        );
      }
    });
  }

  get nameInvalid() {
    const length = [...this.form.name.trim()].length;

    return !length || length > 150;
  }

  get phoneInvalid() {
    return !/^0\d{9}$/.test(
      this.form.phone.trim()
    );
  }

  // Kiểm tra dữ liệu và mở hộp thoại xác nhận
  review(box: HTMLDialogElement) {
    const token = this.auth.session()?.token;

    if (
      !token ||
      !this.email ||
      this.sending() ||
      this.receipt() ||
      this.cart.busy() ||
      this.cart.loadFailed() ||
      !this.lines().length
    ) {
      return;
    }

    this.error.set('');
    this.submitted = true;

    const field = this.nameInvalid
      ? 'name'
      : this.phoneInvalid
        ? 'phone'
        : !this.form.address.trim()
          ? 'address'
          : '';

    if (field) {
      document.getElementById(
        'ship-' + field
      )?.focus();

      return;
    }

    if (!box.open) {
      box.showModal();
    }
  }

  // Gửi đơn hàng sau khi người dùng xác nhận
  async submit(box: HTMLDialogElement) {
    if (!box.open || this.sending()) {
      return;
    }

    box.close();

    const token = this.auth.session()?.token;

    if (
      !token ||
      this.receipt() ||
      this.cart.busy() ||
      this.cart.loadFailed() ||
      !this.lines().length
    ) {
      return;
    }

    const items = this.lines().map(
      ({ product, quantity }) => ({
        productId: product.id,
        quantity,
        price: product.price
      })
    );

    this.sending.set(true);

    try {
      const res = await firstValueFrom(
        this.http.post<{ data: Receipt }>(
          'http://localhost:5000/api/orders',
          {
            ...this.form,
            paymentMethod: 'COD',
            items
          },
          {
            headers: {
              Authorization: 'Bearer ' + token
            },
            timeout: 20000
          }
        )
      );

      if (this.auth.session()?.token !== token) {
        return;
      }

      this.receipt.set(res.data);

      await this.cart.refresh();

    } catch (e) {
      if (this.auth.session()?.token !== token) {
        return;
      }

      const err = e instanceof HttpErrorResponse
        ? e
        : null;

      if (err?.status === 401) {
        this.auth.logout();

        return;
      }

      this.error.set(
        err?.error?.message ||
        'Chưa xác định được kết quả. Hãy kiểm tra đơn trước khi đặt lại.'
      );

      if (!err?.status || err.status === 409) {
        await this.cart.refresh();
      }

    } finally {
      this.sending.set(false);
    }
  }

  imageError(id: string) {
    this.broken.update(
      ids => new Set(ids).add(id)
    );
  }
}