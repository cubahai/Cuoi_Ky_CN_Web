import {
  Component,
  computed,
  inject,
  signal,
  afterNextRender,
  viewChild,
  ElementRef
} from '@angular/core';

import { Router } from '@angular/router';

import {
  CartService,
  CartItem
} from '../../core/services/cart.service';

import {
  AuthService
} from '../../core/services/auth.service';

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  templateUrl: './cart-drawer.component.html',
  styleUrl: './cart-drawer.component.css'
})
export class CartDrawerComponent {

  readonly cart = inject(CartService);

  private readonly auth = inject(AuthService);

  private readonly router = inject(Router);

  private readonly box =
    viewChild.required<ElementRef<HTMLDialogElement>>(
      'box'
    );

  // Từ khóa tìm kiếm
  readonly query = signal('');

  // Mặc định không chọn sản phẩm nào
  private readonly selectedIds =
    signal(new Set<string>());

  // Danh sách hình ảnh bị lỗi
  readonly broken = signal(new Set<string>());

  // Định dạng tiền Việt Nam
  readonly money = new Intl.NumberFormat('vi-VN');

  constructor() {

    // Mở giỏ hàng
    afterNextRender(() => {
      this.box().nativeElement.showModal();
    });

    // Khôi phục lựa chọn khi quay lại từ trang đặt hàng
    if (this.router.url === '/checkout') {

      const prev = history.state;

      if (
        prev?.customer ===
          this.auth.session()?.user.customerId &&
        Array.isArray(prev?.ids)
      ) {

        this.selectedIds.set(
          new Set<string>(prev.ids)
        );

      }

    }

  }

  // Tìm kiếm sản phẩm trong giỏ hàng
  readonly visible = computed(() => {

    const keyword =
      this.query().trim().toLowerCase();

    return this.cart.items().filter(item =>
      item.product.name
        .toLowerCase()
        .includes(keyword)
    );

  });

  // Kiểm tra sản phẩm có thể đặt hàng
  valid(item: CartItem): boolean {

    return (
      item.product.status === 'active' &&
      item.quantity <= item.product.stock
    );

  }

  // Danh sách sản phẩm đủ điều kiện đặt hàng
  readonly available = computed(() =>

    this.cart.items().filter(item =>
      this.valid(item)
    )

  );

  // Danh sách sản phẩm chưa được chọn
  readonly skipped = computed(() =>

    new Set(
      this.cart.items()
        .filter(item =>
          !this.selectedIds().has(item.product.id)
        )
        .map(item => item.product.id)
    )

  );

  // Danh sách sản phẩm đã được chọn
  readonly selected = computed(() =>

    this.available().filter(item =>
      this.selectedIds().has(item.product.id)
    )

  );

  // Tổng số lượng sản phẩm đã chọn
  readonly count = computed(() =>

    this.selected().reduce(
      (sum, item) => sum + item.quantity,
      0
    )

  );

  // Tổng tiền sản phẩm đã chọn
  readonly total = computed(() =>

    this.selected().reduce(
      (sum, item) =>
        sum + item.quantity * item.product.price,
      0
    )

  );

  // Chọn hoặc bỏ chọn một sản phẩm
  toggle(id: string): void {

    const set = new Set(this.selectedIds());

    if (set.has(id)) {

      set.delete(id);

    } else {

      set.add(id);

    }

    this.selectedIds.set(set);

  }

  // Chọn hoặc bỏ chọn tất cả sản phẩm
  selectAll(checked: boolean): void {

    this.selectedIds.set(
      new Set(
        checked
          ? this.available().map(
              item => item.product.id
            )
          : []
      )
    );

  }

  // Xử lý hình ảnh bị lỗi
  imageError(id: string): void {

    this.broken.update(ids =>
      new Set(ids).add(id)
    );

  }

  // Xóa toàn bộ giỏ hàng
  async clear(): Promise<void> {

    if (await this.cart.clear()) {

      this.query.set('');

      this.selectedIds.set(new Set());

    }

  }

  // Chuyển sang trang đặt hàng
  async checkout(): Promise<void> {

    const customer =
      this.auth.session()?.user.customerId;

    if (
      !customer ||
      !this.count() ||
      this.cart.busy() ||
      this.cart.loadFailed()
    ) {
      return;
    }

    const ids = this.selected().map(
      item => item.product.id
    );

    await this.router.navigateByUrl(
      '/checkout',
      {
        state: {
          customer,
          ids
        },
        onSameUrlNavigation: 'reload'
      }
    );

    this.cart.closeDrawer();

  }

  // Tiếp tục mua hàng
  shop(): void {

    this.cart.closeDrawer();

    void this.router.navigateByUrl('/products');

  }

}