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

// Dữ liệu mẫu khi chưa lấy được sản phẩm từ Backend
const FALLBACK_PRODUCTS: Product[] = [
  {
    id: 'demo-cpu-1',
    name: 'AMD Ryzen 7 7800X3D (8 Cores / 16 Threads)',
    category: 'CPU',
    brand: 'AMD',
    price: 10490000,
    originalPrice: 11990000,
    stock: 14,
    warranty: '36 tháng',
    status: 'active',
    specs: 'Socket AM5 • 4.2GHz - 5.0GHz • 96MB L3 Cache • 120W TDP',
  },
  {
    id: 'demo-vga-1',
    name: 'ASUS TUF Gaming GeForce RTX 4070 SUPER OC 12GB',
    category: 'VGA',
    brand: 'ASUS',
    price: 19990000,
    originalPrice: 21500000,
    stock: 8,
    warranty: '36 tháng',
    status: 'active',
    specs: '12GB GDDR6X • 192-bit • Boost 2595MHz • PSU đề xuất 750W',
  },
  {
    id: 'demo-mb-1',
    name: 'MSI MAG B650 TOMAHAWK WIFI',
    category: 'Mainboard',
    brand: 'MSI',
    price: 5490000,
    originalPrice: 5990000,
    stock: 12,
    warranty: '36 tháng',
    status: 'active',
    specs: 'ATX • Socket AM5 • 4x DDR5 • Wi-Fi 6E • 3x M.2 PCIe 4.0',
  },
  {
    id: 'demo-ram-1',
    name: 'Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz',
    category: 'RAM',
    brand: 'Corsair',
    price: 3290000,
    originalPrice: 3690000,
    stock: 22,
    warranty: '36 tháng',
    status: 'active',
    specs: 'DDR5 • 6000MT/s • CL30 • Hỗ trợ AMD EXPO & Intel XMP',
  },
  {
    id: 'demo-ssd-1',
    name: 'Samsung 990 PRO 1TB NVMe M.2 PCIe Gen 4.0',
    category: 'SSD',
    brand: 'Samsung',
    price: 2790000,
    originalPrice: 3190000,
    stock: 30,
    warranty: '60 tháng',
    status: 'active',
    specs: 'M.2 2280 • Đọc 7450MB/s • Ghi 6900MB/s • PCIe 4.0 x4',
  },
  {
    id: 'demo-psu-1',
    name: 'Corsair RM750e 750W 80 Plus Gold Full Modular',
    category: 'PSU',
    brand: 'Corsair',
    price: 2690000,
    originalPrice: 2990000,
    stock: 16,
    warranty: '84 tháng',
    status: 'active',
    specs: '750W • ATX 3.0 • PCIe 5.0 12VHPWR • 80 Plus Gold',
  },
  {
    id: 'demo-cpu-2',
    name: 'Intel Core i5-14600K (14 Cores / 20 Threads)',
    category: 'CPU',
    brand: 'Intel',
    price: 7890000,
    originalPrice: 8690000,
    stock: 19,
    warranty: '36 tháng',
    status: 'active',
    specs: 'Socket LGA1700 • Boost 5.3GHz • 24MB Cache • Hỗ trợ DDR4/DDR5',
  },
  {
    id: 'demo-mon-1',
    name: 'GIGABYTE M27Q 27" IPS 2K 170Hz KVM Gaming',
    category: 'Màn hình',
    brand: 'GIGABYTE',
    price: 6890000,
    originalPrice: 7590000,
    stock: 9,
    warranty: '36 tháng',
    status: 'active',
    specs: '27 inch • QHD 2560x1440 • SS IPS • 170Hz • 0.5ms • USB-C KVM',
  },
];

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

  protected readonly isUsingFallback =
    signal<boolean>(false);

  protected readonly products =
    signal<Product[]>([]);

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

    const set = new Set<string>();

    for (const product of this.products()) {
      if (product.brand) {
        set.add(product.brand);
      }
    }

    return Array.from(set).sort();

  });

  // Đếm số lượng sản phẩm theo danh mục
  protected readonly categoryCounts = computed(() => {

    const counts: Record<string, number> = {};

    for (const product of this.products()) {
      counts[product.category] =
        (counts[product.category] || 0) + 1;
    }

    return counts;

  });

  // Lọc và sắp xếp sản phẩm
  protected readonly filteredProducts = computed(() => {

    // Trang chủ chỉ hiển thị tối đa 8 sản phẩm
    if (!this.catalog) {
      return this.products().slice(0, 8);
    }

    const q =
      this.searchQuery().toLowerCase().trim();

    const category =
      this.selectedCategory();

    const brand =
      this.selectedBrand();

    const sort =
      this.sortBy();

    const filtered = this.products().filter(product => {

      const matchCategory =
        category === 'all' ||
        product.category === category;

      const matchBrand =
        brand === 'all' ||
        product.brand === brand;

      const matchQuery =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        (product.specs || '').toLowerCase().includes(q);

      return matchCategory &&
        matchBrand &&
        matchQuery;

    });

    if (sort === 'price-asc') {
      return [...filtered].sort(
        (a, b) => a.price - b.price
      );
    }

    if (sort === 'price-desc') {
      return [...filtered].sort(
        (a, b) => b.price - a.price
      );
    }

    return filtered;

  });

  constructor() {

    if (this.catalog) {

      this.readFilters();

      this.router.events
        .pipe(takeUntilDestroyed())
        .subscribe(event => {

          if (event instanceof NavigationEnd) {
            this.readFilters();
          }

        });

    }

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

    this.selectedBrand.set('all');

    this.sortBy.set('default');

  }

  ngOnInit(): void {
    this.loadProducts();
  }

  // Tải danh sách sản phẩm
  protected loadProducts(): void {

    this.isLoading.set(true);

    this.productService
      .getProducts({ status: 'active' })
      .subscribe({

        next: res => {

          if (
            res.success &&
            Array.isArray(res.data) &&
            res.data.length > 0
          ) {

            this.products.set(res.data);

            this.isUsingFallback.set(false);

          } else {

            this.products.set(FALLBACK_PRODUCTS);

            this.isUsingFallback.set(true);

          }

          this.finishLoading();

        },

        error: () => {

          this.products.set(FALLBACK_PRODUCTS);

          this.isUsingFallback.set(true);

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
        queryParams: {
          category:
            category === 'all'
              ? null
              : category
        }
      }
    );

  }

  // Đặt lại bộ lọc
  protected resetFilters(): void {

    void this.router.navigateByUrl(
      '/products',
      {
        onSameUrlNavigation: 'reload'
      }
    );

  }

  // Thêm sản phẩm vào giỏ hàng cá nhân
  protected addToCart(
    product: Product
  ): void {

    void this.cartService.addItem(
      product,
      1,
      this.isUsingFallback()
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