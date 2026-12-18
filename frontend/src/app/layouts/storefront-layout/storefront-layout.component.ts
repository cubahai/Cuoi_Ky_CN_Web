import {
  Component,
  inject,
  signal,
  afterRenderEffect,
  viewChild,
  ElementRef
} from '@angular/core';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
  NavigationEnd,
  Router,
  RouterModule
} from '@angular/router';

import {
  FormsModule
} from '@angular/forms';

import {
  AuthService
} from '../../core/services/auth.service';

import {
  CartService
} from '../../core/services/cart.service';

import {
  CartDrawerComponent
} from '../../features/cart/cart-drawer.component';

@Component({
  selector: 'app-storefront-layout',
  standalone: true,

  imports: [
    RouterModule,
    FormsModule,
    CartDrawerComponent
  ],

  templateUrl: './storefront-layout.component.html',

  styleUrl: './storefront-layout.component.css',

  host: {
    '(document:click)': 'closeOutside($event)',
    '(document:focusin)': 'closeOutside($event)',
    '(document:keydown.escape)': 'escape()'
  }
})
export class StorefrontLayoutComponent {

  readonly auth = inject(AuthService);

  readonly cartService = inject(CartService);

  private readonly router = inject(Router);

  readonly categories = [
    'CPU',
    'VGA',
    'Mainboard',
    'RAM',
    'SSD',
    'PSU',
    'Case',
    'Màn hình'
  ];

  readonly account = signal(false);

  readonly mobile = signal(false);

  search = '';

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>(
      'cartDialog'
    );

  constructor() {

    // Hộp thoại thông báo giỏ hàng
    afterRenderEffect(() => {

      const dialog =
        this.dialog().nativeElement;

      if (this.cartService.notice()) {

        if (!dialog.open) {
          dialog.showModal();
        }

      } else if (dialog.open) {

        dialog.close();

      }

    });

    // Theo dõi thay đổi đường dẫn
    this.router.events
      .pipe(takeUntilDestroyed())
      .subscribe(event => {

        if (event instanceof NavigationEnd) {

          this.close();

          this.search =
            this.router.parseUrl(
              event.urlAfterRedirects
            ).queryParams['search'] || '';

          window.scrollTo(0, 0);

        }

      });

  }

  // Chuyển đến trang đăng nhập
  loginForCart(): void {

    this.cartService.notice.set(null);

    void this.router.navigate(
      ['/login'],
      {
        queryParams: {
          returnUrl: this.router.url
        }
      }
    );

  }

  // Đóng dropdown tài khoản
  closeOutside(event: Event): void {

    if (
      event.target instanceof Element &&
      !event.target.closest('.account')
    ) {

      this.account.set(false);

    }

  }

  // Đóng các menu
  close(): void {

    this.account.set(false);

    this.mobile.set(false);

  }

  // Xử lý phím Escape
  escape(): void {

    if (this.cartService.notice()) {
      return;
    }

    if (this.account()) {
      document.getElementById('account-btn')?.focus();
    }

    this.close();

  }

  // Điều hướng sản phẩm
  products(
    category = '',
    search = ''
  ): void {

    this.close();

    this.cartService.closeDrawer();

    void this.router.navigate(
      ['/products'],
      {
        queryParamsHandling: 'merge',
        queryParams: {
          category: category || null,
          search: search.trim() || null,
          page: 1
        },
        onSameUrlNavigation: 'reload'
      }
    );

  }

  // Điều hướng đến cam kết dịch vụ
  async trust(event: Event): Promise<void> {

    event.preventDefault();

    await this.router.navigate(
      ['/'],
      {
        fragment: 'trust-section',
        onSameUrlNavigation: 'reload'
      }
    );

    requestAnimationFrame(() => {

      document
        .getElementById('trust-section')
        ?.scrollIntoView();

    });

  }

  // Đăng xuất
  logout(): void {

    this.close();

    this.auth.logout();

    void this.router.navigateByUrl('/');

  }

}
