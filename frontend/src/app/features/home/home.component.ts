import {
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';

import { CommonModule } from '@angular/common';

import { FormsModule } from '@angular/forms';

import {
  RouterLink,
  ActivatedRoute,
  Router,
  NavigationEnd
} from '@angular/router';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
  Product
} from '../../admin/pages/products/products.component';

import {
  ProductService
} from '../../core/services/product.services';

import {
  CartService
} from '../../core/services/cart.service';

interface CategoryTile {
  id: string;
  label: string;
  subtitle: string;
}

interface HomeProduct extends Product {
  soldCount?: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent implements OnInit {

  private readonly productService =
    inject(ProductService);

  private readonly cartService =
    inject(CartService);

  private readonly router =
    inject(Router);

  private readonly route =
    inject(ActivatedRoute);

  // Xác định trang hiện tại
  protected readonly catalog =
    this.route.snapshot.routeConfig?.path === 'products';

  protected readonly isLoading =
    signal<boolean>(true);

  protected readonly products =
    signal<HomeProduct[]>([]);

  protected readonly bestSellingProducts =
    signal<HomeProduct[]>([]);

  protected readonly isBestSellingLoading =
    signal<boolean>(false);

  protected readonly bestSellingError =
    signal<boolean>(false);

  protected readonly showingLatestProducts =
    signal<boolean>(false);

  protected readonly searchQuery =
    signal<string>('');

  protected readonly selectedCategory =
    signal<string>('all');

  protected readonly selectedBrand =
    signal<string>('all');

  protected readonly sortBy =
    signal<'default' | 'price-asc' | 'price-desc'>(
      'default'
    );

  protected readonly minPriceInput = signal('');
  protected readonly maxPriceInput = signal('');
  protected readonly priceError = signal('');
  protected readonly currentPage = signal(1);
  protected readonly totalItems = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly pageSize = 12;
  protected readonly brandFacets = signal<string[]>([]);
  private appliedMinPrice?: number;
  private appliedMaxPrice?: number;

  protected readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const start = Math.max(1, Math.min(this.currentPage() - 2, total - 4));
    return Array.from({ length: Math.max(0, Math.min(5, total)) }, (_, i) => start + i);
  });

  // Nhận trạng thái thêm thành công từ CartService
  protected readonly recentlyAddedId =
    this.cartService.added;

  protected readonly categories: CategoryTile[] = [
    {
      id: 'CPU',
      label: 'CPU',
      subtitle: 'Intel & AMD'
    },
    {
      id: 'VGA',
      label: 'VGA',
      subtitle: 'RTX & Radeon'
    },
    {
      id: 'Mainboard',
      label: 'Mainboard',
      subtitle: 'AM5 & LGA1700'
    },
    {
      id: 'RAM',
      label: 'RAM',
      subtitle: 'DDR5 & DDR4'
    },
    {
      id: 'SSD',
      label: 'SSD',
      subtitle: 'NVMe Gen 4/5'
    },
    {
      id: 'PSU',
      label: 'PSU',
      subtitle: '80 Plus Gold'
    },
    {
      id: 'Case',
      label: 'Case',
      subtitle: 'Airflow & RGB'
    },
    {
      id: 'Màn hình',
      label: 'Màn hình',
      subtitle: '2K / 4K 165Hz+'
    },
  ];

  // Danh sách thương hiệu
  protected readonly availableBrands = computed(() => {

    if (this.brandFacets().length) return this.brandFacets();

    const set = new Set<string>();

    for (const product of this.products()) {
      if (product.brand) {
        set.add(product.brand);
      }
    }

    return Array.from(set).sort();

  });

  // Lọc và sắp xếp sản phẩm
  protected readonly filteredProducts = computed(() => {
    return this.products();

  });

  protected readonly displayedProducts =
    computed<HomeProduct[]>(() =>
      this.filteredProducts()
    );

  constructor() {

    this.readFilters();
    this.router.events
      .pipe(takeUntilDestroyed())
      .subscribe(event => {
        if (event instanceof NavigationEnd) {
          this.readFilters();
          this.loadProducts();
        }
      });

  }

  private readFilters(): void {

    const params =
      this.route.snapshot.queryParamMap;

    this.searchQuery.set(
      params.get('search') || ''
    );

    this.selectedCategory.set(
      params.get('category') || 'all'
    );

    this.selectedBrand.set(params.get('brand') || 'all');
    this.sortBy.set((params.get('sort') as 'default' | 'price-asc' | 'price-desc') || 'default');
    this.minPriceInput.set(params.get('minPrice') || '');
    this.maxPriceInput.set(params.get('maxPrice') || '');
    this.appliedMinPrice = params.has('minPrice') ? Number(params.get('minPrice')) : undefined;
    this.appliedMaxPrice = params.has('maxPrice') ? Number(params.get('maxPrice')) : undefined;
    this.currentPage.set(Math.max(1, Number(params.get('page')) || 1));

  }

  ngOnInit(): void {
    this.loadProducts();

    if (!this.catalog) {
      this.loadBestSelling();
    }
  }

  protected loadBestSelling(): void {
    this.isBestSellingLoading.set(true);
    this.bestSellingError.set(false);
    this.showingLatestProducts.set(false);

    this.productService.getBestSellingProducts(10).subscribe({
      next: response => {
        const validResponse =
          response.success && Array.isArray(response.data);
        const bestSellers = validResponse ? response.data.slice(0, 10) : [];
        if (bestSellers.length) {
          this.bestSellingProducts.set(bestSellers);
          this.isBestSellingLoading.set(false);
          return;
        }
        this.loadLatestProducts();
      },
      error: () => {
        this.loadLatestProducts();
      }
    });
  }

  private loadLatestProducts(): void {
    this.showingLatestProducts.set(true);
    this.productService.getProducts({ status: 'active', page: 1, limit: 10, sort: 'default' }).subscribe({
      next: response => {
        const latest = response.success && Array.isArray(response.data)
          ? response.data.slice(0, 10)
          : [];
        this.bestSellingProducts.set(latest);
        this.bestSellingError.set(!response.success);
        this.isBestSellingLoading.set(false);
      },
      error: () => {
        this.bestSellingProducts.set([]);
        this.bestSellingError.set(true);
        this.isBestSellingLoading.set(false);
      }
    });
  }

  // Tải danh sách sản phẩm
  protected loadProducts(): void {

    this.isLoading.set(true);

    this.productService
      .getProducts({
        status: 'active',
        search: this.searchQuery(),
        category: this.selectedCategory(),
        brand: this.selectedBrand(),
        minPrice: this.appliedMinPrice,
        maxPrice: this.appliedMaxPrice,
        sort: this.sortBy(),
        page: this.currentPage(),
        limit: this.pageSize
      })
      .subscribe({

        next: res => {

          const productList = res.success && Array.isArray(res.data) ? res.data : [];
          this.products.set(productList);
          this.totalItems.set(res.pagination?.totalItems ?? productList.length);
          this.totalPages.set(res.pagination?.totalPages ?? 0);
          this.currentPage.set(res.pagination?.page ?? this.currentPage());
          this.brandFacets.set(res.facets?.brands ?? []);

          this.finishLoading();

        },

        error: () => {

          this.products.set([]);
          this.totalItems.set(0);
          this.totalPages.set(0);

          this.finishLoading();

        }

      });

  }

  private finishLoading(): void {

    this.isLoading.set(false);

    if (
      !this.catalog &&
      this.route.snapshot.fragment === 'trust-section'
    ) {

      requestAnimationFrame(() => {
        document
          .getElementById('trust-section')
          ?.scrollIntoView();
      });

    }

  }

  // Chọn danh mục sản phẩm
  protected selectCategory(
    category: string
  ): void {

    void this.router.navigate(
      ['/products'],
      {
        queryParamsHandling: 'merge',
        queryParams: {
          category:
            category === 'all'
              ? null
              : category,
          page: 1
        }
      }
    );

  }

  // Đặt lại bộ lọc
  protected resetFilters(): void {
    void this.router.navigate(this.catalog ? ['/products'] : ['/'], {
      queryParams: {},
      onSameUrlNavigation: 'reload'
    });
  }

  protected applyPriceFilter(): void {
    const minText = this.minPriceInput().trim();
    const maxText = this.maxPriceInput().trim();
    const min = minText ? Number(minText) : undefined;
    const max = maxText ? Number(maxText) : undefined;
    if ((minText && (!Number.isFinite(min) || min! < 0)) || (maxText && (!Number.isFinite(max) || max! < 0))) {
      this.priceError.set('Vui lòng nhập mức giá hợp lệ, không âm.');
      return;
    }
    if (min !== undefined && max !== undefined && min > max) {
      this.priceError.set('Giá thấp nhất không được lớn hơn giá cao nhất.');
      return;
    }
    this.priceError.set('');
    void this.router.navigate([], { relativeTo: this.route, queryParamsHandling: 'merge', queryParams: { minPrice: min ?? null, maxPrice: max ?? null, page: 1 } });
  }

  protected clearPriceFilter(): void {
    this.minPriceInput.set('');
    this.maxPriceInput.set('');
    this.priceError.set('');
    void this.router.navigate([], { relativeTo: this.route, queryParamsHandling: 'merge', queryParams: { minPrice: null, maxPrice: null, page: 1 } });
  }

  protected setPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    void this.router.navigate([], { relativeTo: this.route, queryParamsHandling: 'merge', queryParams: { page } });
  }

  protected updateCatalogParam(key: 'brand' | 'sort', value: string): void {
    if (key === 'brand') this.selectedBrand.set(value);
    else this.sortBy.set(value as 'default' | 'price-asc' | 'price-desc');
    void this.router.navigate([], { relativeTo: this.route, queryParamsHandling: 'merge', queryParams: { [key]: value === 'all' || value === 'default' ? null : value, page: 1 } });
  }

  // Thêm sản phẩm vào giỏ hàng cá nhân
  protected addToCart(
    product: Product
  ): void {

    void this.cartService.addItem(
      product,
      1,
      false
    );

  }

  // Tính phần trăm giảm giá
  protected getDiscountPercent(
    product: Product
  ): number {

    if (
      !product.originalPrice ||
      product.originalPrice <= product.price
    ) {
      return 0;
    }

    return Math.round(
      (
        (product.originalPrice - product.price) /
        product.originalPrice
      ) * 100
    );

  }

  // Định dạng tiền Việt Nam
  protected formatVnd(
    amount: number
  ): string {

    return new Intl.NumberFormat('vi-VN')
      .format(amount) + 'đ';

  }

}
