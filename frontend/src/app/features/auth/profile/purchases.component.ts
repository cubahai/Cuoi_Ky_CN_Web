import {
  Component,
  computed,
  inject,
  input,
  signal
} from '@angular/core';

import { DatePipe } from '@angular/common';

import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import { firstValueFrom } from 'rxjs';

import {
  AuthService
} from '../../../core/services/auth.service';

// Danh sách trạng thái đơn hàng
const labels = {
  pending: 'Chờ xác nhận',
  processing: 'Đang đóng gói',
  shipping: 'Đang giao hàng',
  cancelled: 'Đã hủy',
  completed: 'Đã nhận hàng'
};

interface Order {
  id: string;
  createdAt: string;
  status: keyof typeof labels;

  name: string;
  phone: string;
  address: string;
  notes: string | null;

  total: number;
  paymentMethod: string;
  paymentStatus: string;

  items: {
    sku: string;
    name: string;
    price: number;
    qty: number;
    imageUrl: string | null;
  }[];
}

@Component({
  selector: 'app-purchases',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './purchases.component.html',
  styleUrl: './purchases.component.css'
})
export class PurchasesComponent {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private url = 'http://localhost:5000/api/orders';

  historyMode = input.required<boolean>();

  orders = signal<Order[]>([]);

  selected = signal<Order | null>(null);

  action = signal<'detail' | 'cancel' | 'receive'>(
    'detail'
  );

  busy = signal(false);
  error = signal('');
  message = signal('');

  filter = signal('');

  labels = labels;

  tabs = Object.entries(labels).filter(
    ([key]) => key !== 'completed'
  );

  money = new Intl.NumberFormat('vi-VN');

  // Phân loại Đơn mua và Lịch sử mua
  visible = computed(() =>
    this.orders().filter(o =>
      this.historyMode()
        ? o.status === 'completed'
        : o.status !== 'completed' &&
          (
            !this.filter() ||
            o.status === this.filter()
          )
    )
  );

  ngOnChanges() {
    this.filter.set('');
    this.message.set('');

    void this.load();
  }

  // Gửi yêu cầu đến Backend
  private request<T>(
    path = '',
    method = 'GET'
  ) {
    const token = this.auth.session()?.token;

    return firstValueFrom(
      this.http.request<{ data: T }>(
        method,
        this.url + path,
        {
          headers: {
            Authorization: 'Bearer ' + token
          },
          timeout: 15000
        }
      )
    );
  }

  // Xử lý lỗi
  private fail(e: unknown) {
    const err = e instanceof HttpErrorResponse
      ? e
      : null;

    if (
      err?.status === 401 ||
      err?.status === 403
    ) {
      this.auth.logout();
    }

    this.error.set(
      err?.error?.message ||
      'Chưa xác định được kết quả. Hãy tải lại danh sách.'
    );
  }

  // Tải danh sách đơn hàng
  async load() {
    if (this.busy()) return;

    this.busy.set(true);
    this.error.set('');

    try {
      const response = await this.request<Order[]>();

      this.orders.set(response.data);

    } catch (e) {
      this.fail(e);

    } finally {
      this.busy.set(false);
    }
  }

  // Mở Modal
  open(
    box: HTMLDialogElement,
    order: Order,
    mode: 'detail' | 'cancel' | 'receive'
  ) {
    if (this.busy() || box.open) {
      return;
    }

    this.action.set(mode);
    this.selected.set(order);

    box.showModal();
  }

  // Xác nhận hủy đơn hoặc nhận hàng
  async confirm(box: HTMLDialogElement) {
    const order = this.selected();
    const mode = this.action();

    if (
      !box.open ||
      !order ||
      mode === 'detail' ||
      this.busy()
    ) {
      return;
    }

    box.close();

    this.busy.set(true);
    this.error.set('');
    this.message.set('');

    try {
      const path =
        '/' +
        encodeURIComponent(order.id) +
        '/' +
        mode;

      const { data } = await this.request<Order>(
        path,
        'PATCH'
      );

      this.orders.update(rows =>
        rows.map(o =>
          o.id === order.id ? data : o
        )
      );

      this.message.set(
        mode === 'cancel'
          ? 'Đã hủy đơn hàng.'
          : 'Đã chuyển đơn sang Lịch sử mua.'
      );

    } catch (e) {
      this.fail(e);

      if (
        e instanceof HttpErrorResponse &&
        [404, 409].includes(e.status)
      ) {
        try {
          const response =
            await this.request<Order[]>();

          this.orders.set(response.data);

        } catch (retryError) {
          this.fail(retryError);
        }
      }

    } finally {
      this.busy.set(false);
    }
  }
}