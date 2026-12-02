import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Product } from '../../admin/pages/products/products.component';
import { ProductService } from '../../core/services/product.services';
import { CartService } from '../../core/services/cart.service';

interface CategoryTile {
  id: string;
  label: string;
  subtitle: string;
}

interface BuilderPreset {
  id: 'gaming' | 'workstation' | 'office';
  label: string;
  tagline: string;
  compatibilityNote: string;
  totalWattage: string;
  parts: {
    role: string;
    name: string;
    spec: string;
    price: number;
    category: string;
    brand: string;
  }[];
}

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
  imports: [CommonModule, FormsModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isLoading = signal<boolean>(true);
  protected readonly isUsingFallback = signal<boolean>(false);
  protected readonly products = signal<Product[]>([]);

  protected readonly searchQuery = signal<string>('');
  protected readonly selectedCategory = signal<string>('all');
  protected readonly selectedBrand = signal<string>('all');
  protected readonly sortBy = signal<'default' | 'price-asc' | 'price-desc'>('default');
  protected readonly recentlyAddedId = signal<string | null>(null);

  protected readonly activePresetId = signal<'gaming' | 'workstation' | 'office'>('gaming');

  protected readonly categories: CategoryTile[] = [
    { id: 'CPU', label: 'CPU', subtitle: 'Intel & AMD' },
    { id: 'VGA', label: 'VGA', subtitle: 'RTX & Radeon' },
    { id: 'Mainboard', label: 'Mainboard', subtitle: 'AM5 & LGA1700' },
    { id: 'RAM', label: 'RAM', subtitle: 'DDR5 & DDR4' },
    { id: 'SSD', label: 'SSD', subtitle: 'NVMe Gen 4/5' },
    { id: 'PSU', label: 'PSU', subtitle: '80 Plus Gold' },
    { id: 'Case', label: 'Case', subtitle: 'Airflow & RGB' },
    { id: 'Màn hình', label: 'Màn hình', subtitle: '2K / 4K 165Hz+' },
  ];

  protected readonly builderPresets: BuilderPreset[] = [
    {
      id: 'gaming',
      label: 'Gaming 2K High-FPS',
      tagline: 'Tối ưu chiến game AAA & eSports ở độ phân giải 1440p 165Hz+',
      compatibilityNote: 'Socket AM5 • DDR5 6000MHz • Nguồn ATX 3.0 dư tải 220W',
      totalWattage: '~460W / 750W',
      parts: [
        { role: 'CPU', name: 'AMD Ryzen 7 7800X3D', spec: 'Socket AM5 • 8C/16T', price: 10490000, category: 'CPU', brand: 'AMD' },
        { role: 'VGA', name: 'ASUS TUF RTX 4070 SUPER 12GB', spec: 'GDDR6X • DLSS 3.5', price: 19990000, category: 'VGA', brand: 'ASUS' },
        { role: 'Mainboard', name: 'MSI MAG B650 TOMAHAWK WIFI', spec: 'ATX • AM5 • DDR5', price: 5490000, category: 'Mainboard', brand: 'MSI' },
        { role: 'RAM', name: 'Corsair Vengeance 32GB DDR5', spec: '2x16GB • 6000MHz', price: 3290000, category: 'RAM', brand: 'Corsair' },
        { role: 'PSU', name: 'Corsair RM750e 750W Gold', spec: 'ATX 3.0 • Full Modular', price: 2690000, category: 'PSU', brand: 'Corsair' },
      ],
    },
    {
      id: 'workstation',
      label: 'Đồ họa & AI Render',
      tagline: 'Đa nhân mạnh mẽ cho Premiere, Blender, Stable Diffusion & LLM',
      compatibilityNote: 'Socket LGA1700 • PCIe 4.0 x4 • Tản nhiệt & nguồn chuẩn tải nặng',
      totalWattage: '~520W / 850W',
      parts: [
        { role: 'CPU', name: 'Intel Core i7-14700K', spec: '20 Cores • 28 Threads', price: 10890000, category: 'CPU', brand: 'Intel' },
        { role: 'VGA', name: 'GIGABYTE RTX 4070 Ti SUPER 16GB', spec: '16GB VRAM • CUDA', price: 24500000, category: 'VGA', brand: 'GIGABYTE' },
        { role: 'Mainboard', name: 'ASUS PRIME Z790-P WIFI', spec: 'ATX • LGA1700 • DDR5', price: 6190000, category: 'Mainboard', brand: 'ASUS' },
        { role: 'RAM', name: 'Kingston Fury Beast 64GB DDR5', spec: '2x32GB • 5600MHz', price: 5890000, category: 'RAM', brand: 'Kingston' },
        { role: 'SSD', name: 'Samsung 990 PRO 2TB NVMe', spec: 'PCIe 4.0 • 7450MB/s', price: 4790000, category: 'SSD', brand: 'Samsung' },
      ],
    },
    {
      id: 'office',
      label: 'Văn phòng & Lập trình',
      tagline: 'Vận hành êm ái, đa nhiệm mượt mà với chi phí tối ưu nhất',
      compatibilityNote: 'Socket LGA1700 • Dual-Channel RAM • Tiết kiệm điện năng',
      totalWattage: '~210W / 550W',
      parts: [
        { role: 'CPU', name: 'Intel Core i5-14600K', spec: '14 Cores • iGPU UHD 770', price: 7890000, category: 'CPU', brand: 'Intel' },
        { role: 'Mainboard', name: 'MSI PRO B760M-A WIFI DDR5', spec: 'mATX • LGA1700', price: 3690000, category: 'Mainboard', brand: 'MSI' },
        { role: 'RAM', name: 'Corsair Vengeance 32GB DDR5', spec: '2x16GB • 5600MHz', price: 2890000, category: 'RAM', brand: 'Corsair' },
        { role: 'SSD', name: 'Samsung 990 PRO 1TB NVMe', spec: 'PCIe 4.0 • M.2 2280', price: 2790000, category: 'SSD', brand: 'Samsung' },
        { role: 'Màn hình', name: 'GIGABYTE M27Q 27" 2K IPS', spec: '2560x1440 • USB-C KVM', price: 6890000, category: 'Màn hình', brand: 'GIGABYTE' },
      ],
    },
  ];

  protected readonly availableBrands = computed(() => {
    const set = new Set<string>();
    for (const p of this.products()) {
      if (p.brand) set.add(p.brand);
    }
    return Array.from(set).sort();
  });

  protected readonly categoryCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const p of this.products()) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  });

  protected readonly filteredProducts = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const cat = this.selectedCategory();
    const brand = this.selectedBrand();
    const sort = this.sortBy();

    const filtered = this.products().filter((p) => {
      const matchCat = cat === 'all' || p.category === cat;
      const matchBrand = brand === 'all' || p.brand === brand;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.specs.toLowerCase().includes(q);
      return matchCat && matchBrand && matchQuery;
    });

    if (sort === 'price-asc') {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sort === 'price-desc') {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    return filtered;
  });

  protected readonly activePreset = computed(
    () => this.builderPresets.find((p) => p.id === this.activePresetId()) ?? this.builderPresets[0]
  );

  protected readonly activePresetTotal = computed(() =>
    this.activePreset().parts.reduce((sum, part) => sum + part.price, 0)
  );

  ngOnInit(): void {
    this.loadProducts();

    const onSelectCat = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        this.selectedCategory.set(customEvent.detail);
      }
    };
    const onSearch = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      this.searchQuery.set(customEvent.detail ?? '');
    };

    window.addEventListener('pcmarket:select-category', onSelectCat);
    window.addEventListener('pcmarket:search', onSearch);

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('pcmarket:select-category', onSelectCat);
      window.removeEventListener('pcmarket:search', onSearch);
    });
  }

  protected loadProducts(): void {
    this.isLoading.set(true);
    this.productService.getProducts({ status: 'active' }).subscribe({
      next: (res) => {
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          this.products.set(res.data);
          this.isUsingFallback.set(false);
        } else {
          this.products.set(FALLBACK_PRODUCTS);
          this.isUsingFallback.set(true);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.products.set(FALLBACK_PRODUCTS);
        this.isUsingFallback.set(true);
        this.isLoading.set(false);
      },
    });
  }

  protected selectCategory(categoryId: string): void {
    this.selectedCategory.set(categoryId);
    const el = document.getElementById('catalog-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  protected resetFilters(): void {
    this.searchQuery.set('');
    this.selectedCategory.set('all');
    this.selectedBrand.set('all');
    this.sortBy.set('default');
  }

  protected addToCart(product: Product): void {
    this.cartService.addItem(product, 1);
    this.recentlyAddedId.set(product.id);
    setTimeout(() => {
      if (this.recentlyAddedId() === product.id) {
        this.recentlyAddedId.set(null);
      }
    }, 1500);
  }

  protected addPresetBuildToCart(): void {
    const preset = this.activePreset();
    for (const part of preset.parts) {
      const syntheticProduct: Product = {
        id: `build-${preset.id}-${part.role.toLowerCase()}`,
        name: part.name,
        category: part.category,
        brand: part.brand,
        price: part.price,
        originalPrice: part.price,
        stock: 10,
        warranty: '36 tháng',
        status: 'active',
        specs: part.spec,
      };
      this.cartService.addItem(syntheticProduct, 1);
    }
    this.cartService.openDrawer();
  }

  protected scrollTo(id: string): void {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  protected getDiscountPercent(product: Product): number {
    if (!product.originalPrice || product.originalPrice <= product.price) return 0;
    return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
  }

  protected formatVnd(amount: number): string {
    return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
  }
}
