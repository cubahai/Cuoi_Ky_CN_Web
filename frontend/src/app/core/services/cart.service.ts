import {
  Injectable,
  computed,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';

import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import { firstValueFrom } from 'rxjs';

import { AuthService } from './auth.service';

import type {
  Product
} from '../../admin/pages/products/products.component';

import type {
  ApiResponse
} from './product.services';

export interface CartItem {
  product: Product;
  quantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private readonly url = 'http://localhost:5000/api/cart';

  private readonly token = computed(() => {
    const s = this.auth.session();

    return s?.user.role === 'user'
      ? s.token
      : '';
  });

  private readonly rows = signal<CartItem[]>([]);
  private readonly owner = signal('');

  readonly items = computed(() =>
    this.token() && this.owner() === this.token()
      ? this.rows()
      : []
  );

  readonly totalItems = computed(() =>
    this.items().reduce(
      (sum, i) => sum + i.quantity,
      0
    )
  );

  readonly subtotal = computed(() =>
    this.items().reduce(
      (sum, i) => sum + i.quantity * i.product.price,
      0
    )
  );

  readonly busy = signal(false);

  readonly isDrawerOpen = signal(false);

  readonly notice = signal<{
    message: string;
    login: boolean;
  } | null>(null);

  readonly loadFailed = signal(false);

  readonly added = signal<string | null>(null);

  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      const token = this.token();

      untracked(() => {
        this.owner.set('');
        this.rows.set([]);
        this.busy.set(false);
        this.added.set(null);
        this.loadFailed.set(false);

        this.closeDrawer();

        if (token) {
          this.notice.set(null);
          void this.request('GET');
        }
      });
    });
  }

  private warn(message: string, login = false) {
    this.notice.set({
      message,
      login
    });
  }

  private allowed() {
    if (!this.auth.session()) {
      this.warn(
        'Vui lòng đăng nhập để sử dụng giỏ hàng.',
        true
      );

      return false;
    }

    if (!this.token()) {
      this.warn(
        'Giỏ hàng chỉ dành cho tài khoản khách hàng.'
      );

      return false;
    }

    return true;
  }

  openDrawer() {
    if (!this.allowed()) return;

    this.isDrawerOpen.set(true);

    if (!this.busy()) {
      void this.request('GET');
    }
  }

  closeDrawer() {
    this.isDrawerOpen.set(false);
  }

  toggleDrawer() {
    this.isDrawerOpen()
      ? this.closeDrawer()
      : this.openDrawer();
  }

  async addItem(
    product: Product,
    quantity = 1,
    demo = false
  ) {
    if (!this.allowed()) return false;

    if (
      demo ||
      product.stock <= 0 ||
      product.status !== 'active'
    ) {
      this.warn(
        'Sản phẩm mẫu hoặc ngừng bán không thể thêm vào giỏ.'
      );

      return false;
    }

    this.added.set(null);

    const ok = await this.request(
      'POST',
      '/items',
      {
        productId: product.id,
        quantity
      }
    );

    if (ok) {
      clearTimeout(this.timer);

      this.added.set(product.id);

      this.timer = setTimeout(
        () => this.added.set(null),
        1500
      );
    }

    return ok;
  }

  updateQuantity(id: string, quantity: number) {
    if (quantity === 0) {
      return this.removeItem(id);
    }

    return this.request(
      'PATCH',
      '/items/' + encodeURIComponent(id),
      { quantity }
    );
  }

  removeItem(id: string) {
    return this.request(
      'DELETE',
      '/items/' + encodeURIComponent(id)
    );
  }

  clear() {
    return this.request('DELETE');
  }

  refresh() {
    return this.request('GET');
  }

  private async request(
    method: string,
    path = '',
    body?: object
  ) {
    if (!this.allowed()) return false;

    if (this.busy()) {
      this.warn(
        'Giỏ hàng đang cập nhật. Vui lòng thử lại sau.'
      );

      return false;
    }

    const token = this.token();

    this.busy.set(true);

    try {
      const res = await firstValueFrom(
        this.http.request<ApiResponse<CartItem[]>>(
          method,
          this.url + path,
          {
            body,
            headers: {
              Authorization: 'Bearer ' + token
            },
            timeout: 10000
          }
        )
      );

      if (this.token() !== token) return false;

      if (!res.success || !Array.isArray(res.data)) {
        throw new Error();
      }

      this.rows.set(res.data);
      this.owner.set(token);
      this.loadFailed.set(false);

      return true;
    } catch (e) {
      if (this.token() !== token) return false;

      const err = e instanceof HttpErrorResponse
        ? e
        : null;

      if (err?.status === 401 || err?.status === 403) {
        this.auth.logout();

        this.warn(
          err.status === 401
            ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
            : 'Tài khoản không có quyền sử dụng giỏ hàng.',
          true
        );
      } else {
        if (method === 'GET') {
          this.loadFailed.set(true);
        }

        this.warn(
          err?.error?.message ||
          'Không thể đồng bộ giỏ hàng. Vui lòng mở lại giỏ để kiểm tra.'
        );
      }

      return false;
    } finally {
      if (this.token() === token) {
        this.busy.set(false);
      }
    }
  }
}