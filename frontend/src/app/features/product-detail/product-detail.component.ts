import {
  Component,
  computed,
  inject,
  signal
} from '@angular/core';

import { Title } from '@angular/platform-browser';

import { HttpErrorResponse } from '@angular/common/http';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Product } from '../../admin/pages/products/products.component';

import { ProductService } from '../../core/services/product.services';

import { CartService } from '../../core/services/cart.service';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.css'
})
export class ProductDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly productsApi = inject(ProductService);
  private readonly auth = inject(AuthService);

  readonly cart = inject(CartService);

  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly loadError = signal('');
  readonly product = signal<Product | null>(null);
  readonly related = signal<Product[]>([]);
  readonly qty = signal(1);
  readonly broken = signal(new Set<string>());
  readonly buying = signal(false);
  private loadSeq = 0;

  readonly recentlyAddedId = this.cart.added;
  readonly loggedIn = computed(() =>
    this.auth.session()?.user.role === 'user'
  );

  readonly specList = computed(() => {
    const specs = this.product()?.specs?.trim();

    if (!specs) {
      return [];
    }

    return specs
      .split(/[•|]/)
      .map(part => part.trim())
      .filter(Boolean);
  });

  readonly canBuy = computed(() => {
    const item = this.product();

    return !!item &&
      item.stock > 0 &&
      item.status === 'active';
  });

  readonly discountPercent = computed(() => {
    const item = this.product();

    if (
      !item?.originalPrice ||
      item.originalPrice <= item.price
    ) {
      return 0;
    }

    return Math.round(
      ((item.originalPrice - item.price) /
        item.originalPrice) * 100
    );
  });

  constructor() {
    this.route.paramMap.pipe(
      takeUntilDestroyed()
    ).subscribe(params => {
      void this.load(params.get('id') ?? '');
    });
  }

  private load(id: string) {
    const seq = ++this.loadSeq;
    const sku = id.trim();

    window.scrollTo({ top: 0, behavior: 'auto' });

    this.loading.set(true);
    this.notFound.set(false);
    this.loadError.set('');
    this.product.set(null);
    this.related.set([]);
    this.qty.set(1);
    this.buying.set(false);

    if (!sku) {
      this.loading.set(false);
      this.notFound.set(true);
      this.title.setTitle('Không tìm thấy sản phẩm | PcMarket');
      return;
    }

    this.productsApi.getProductById(sku).subscribe({
      next: res => {
        if (seq !== this.loadSeq) {
          return;
        }

        if (!res.success || !res.data) {
          this.loading.set(false);
          this.notFound.set(true);
          this.title.setTitle('Không tìm thấy sản phẩm | PcMarket');
          return;
        }

        this.product.set(res.data);
        this.qty.set(1);
        this.title.setTitle(`${res.data.name} | PcMarket`);
        this.loading.set(false);
        this.loadRelated(res.data, seq);
      },
      error: err => {
        if (seq !== this.loadSeq) {
          return;
        }

        this.loading.set(false);

        if (err instanceof HttpErrorResponse && err.status === 404) {
          this.notFound.set(true);
          this.title.setTitle('Không tìm thấy sản phẩm | PcMarket');
          return;
        }

        this.loadError.set(
          err instanceof HttpErrorResponse
            ? (err.error?.message || 'Không tải được thông tin sản phẩm.')
            : 'Không tải được thông tin sản phẩm.'
        );
        this.title.setTitle('Chi tiết sản phẩm | PcMarket');
      }
    });
  }

  private loadRelated(current: Product, seq: number) {
    this.productsApi.getProducts({
      category: current.category,
      status: 'active'
    }).subscribe({
      next: res => {
        if (seq !== this.loadSeq) {
          return;
        }

        if (!res.success || !Array.isArray(res.data)) {
          return;
        }

        this.related.set(
          res.data
            .filter(item => item.id !== current.id)
            .slice(0, 8)
        );
      },
      error: () => {
        if (seq === this.loadSeq) {
          this.related.set([]);
        }
      }
    });
  }

  retry() {
    void this.load(this.route.snapshot.paramMap.get('id') ?? '');
  }

  markBroken(id: string) {
    this.broken.update(set => {
      const next = new Set(set);
      next.add(id);
      return next;
    });
  }

  decreaseQty() {
    this.qty.update(value => Math.max(1, value - 1));
  }

  increaseQty() {
    const max = this.product()?.stock ?? 1;
    this.qty.update(value => Math.min(max, value + 1));
  }

  addToCart() {
    const item = this.product();

    if (!item || !this.canBuy()) {
      return;
    }

    void this.cart.addItem(item, this.qty());
  }

  async buyNow() {
    const item = this.product();

    if (!item || !this.canBuy() || this.buying()) {
      return;
    }

    this.buying.set(true);

    const ok = await this.cart.addItem(item, this.qty());

    this.buying.set(false);

    if (!ok) {
      return;
    }

    void this.router.navigate(['/checkout'], {
      state: {
        ids: [item.id],
        customer: this.auth.session()?.user.customerId
      }
    });
  }

  formatVnd(amount: number) {
    return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
  }
}
