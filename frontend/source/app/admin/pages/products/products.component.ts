import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface Product {
  id: string;
  name: string;
  category: string;
  brand: string;
  price: number;
  originalPrice: number;
  stock: number;
  warranty: string;
  status: 'active' | 'out_of_stock' | 'draft';
  specs: string;
  imageUrl?: string;
}

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products.component.html',
  styleUrl: './products.component.css',
})
export class AdminProductsComponent {
  protected readonly searchQuery = signal<string>('');
  protected readonly selectedCategory = signal<string>('all');
  protected readonly selectedBrand = signal<string>('all');
  protected readonly selectedStatus = signal<string>('all');

  protected readonly isModalOpen = signal<boolean>(false);
  protected readonly isEditing = signal<boolean>(false);

  protected readonly categories = ['CPU', 'VGA', 'RAM', 'Mainboard', 'SSD', 'PSU', 'Case', 'Màn hình'];
  protected readonly brands = ['Intel', 'AMD', 'ASUS', 'MSI', 'GIGABYTE', 'Corsair', 'Samsung', 'Kingston'];

  protected readonly formData = signal<Partial<Product>>({
    name: '',
    category: 'VGA',
    brand: 'ASUS',
    price: 0,
    originalPrice: 0,
    stock: 10,
    warranty: '36 tháng',
    status: 'active',
    specs: '',
  });

  protected readonly productList = signal<Product[]>([
    {
      id: 'PCM-VGA-01',
      name: 'VGA ASUS ROG Strix GeForce RTX 4080 16GB GDDR6X',
      category: 'VGA',
      brand: 'ASUS',
      price: 34500000,
      originalPrice: 37900000,
      stock: 8,
      warranty: '36 tháng',
      status: 'active',
      specs: '16GB GDDR6X, 256-bit, Boost Clock 2535 MHz, 3 Fan Axial-tech',
    },
    {
      id: 'PCM-CPU-02',
      name: 'CPU Intel Core i7 14700K (20 nhân, 28 luồng, up to 5.6GHz)',
      category: 'CPU',
      brand: 'Intel',
      price: 10890000,
      originalPrice: 11990000,
      stock: 15,
      warranty: '36 tháng',
      status: 'active',
      specs: 'Socket LGA1700, 33MB Cache, TDP 125W (Max 253W)',
    },
    {
      id: 'PCM-CPU-03',
      name: 'CPU AMD Ryzen 7 7800X3D (8 nhân, 16 luồng, 3D V-Cache)',
      category: 'CPU',
      brand: 'AMD',
      price: 11200000,
      originalPrice: 12500000,
      stock: 4,
      warranty: '36 tháng',
      status: 'active',
      specs: 'Socket AM5, 104MB Cache, Max 5.0GHz, chuyên Gaming đỉnh cao',
    },
    {
      id: 'PCM-MB-04',
      name: 'Mainboard MSI MAG Z790 TOMAHAWK WIFI DDR5',
      category: 'Mainboard',
      brand: 'MSI',
      price: 6490000,
      originalPrice: 7100000,
      stock: 12,
      warranty: '36 tháng',
      status: 'active',
      specs: 'ATX, LGA1700, 4x DDR5 up to 7200+ MHz, PCIe 5.0, Wi-Fi 6E',
    },
    {
      id: 'PCM-RAM-05',
      name: 'RAM Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz Black',
      category: 'RAM',
      brand: 'Corsair',
      price: 3150000,
      originalPrice: 3450000,
      stock: 22,
      warranty: '36 tháng',
      status: 'active',
      specs: 'DDR5, 6000MHz, CL30, Intel XMP 3.0 & AMD EXPO',
    },
    {
      id: 'PCM-SSD-06',
      name: 'Ổ cứng SSD Samsung 990 Pro 2TB M.2 NVMe PCIe Gen 4x4',
      category: 'SSD',
      brand: 'Samsung',
      price: 4890000,
      originalPrice: 5390000,
      stock: 0,
      warranty: '60 tháng',
      status: 'out_of_stock',
      specs: 'Đọc 7,450 MB/s, Ghi 6,900 MB/s, Controller Samsung Pascal',
    },
    {
      id: 'PCM-PSU-07',
      name: 'Nguồn máy tính Corsair RM850e 850W 80 Plus Gold ATX 3.0',
      category: 'PSU',
      brand: 'Corsair',
      price: 3190000,
      originalPrice: 3590000,
      stock: 10,
      warranty: '84 tháng',
      status: 'active',
      specs: 'Full Modular, Chuẩn PCIe 5.0 12VHPWR cho RTX 40 series',
    },
    {
      id: 'PCM-VGA-08',
      name: 'VGA GIGABYTE GeForce RTX 4070 SUPER GAMING OC 12G',
      category: 'VGA',
      brand: 'GIGABYTE',
      price: 18990000,
      originalPrice: 20500000,
      stock: 2,
      warranty: '36 tháng',
      status: 'active',
      specs: '12GB GDDR6X, WINDFORCE 3X Cooling System, Dual BIOS',
    },
  ]);

  protected readonly filteredProducts = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const cat = this.selectedCategory();
    const br = this.selectedBrand();
    const st = this.selectedStatus();

    return this.productList().filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.specs.toLowerCase().includes(q);

      const matchCat = cat === 'all' || p.category === cat;
      const matchBrand = br === 'all' || p.brand === br;
      const matchStatus = st === 'all' || p.status === st;

      return matchSearch && matchCat && matchBrand && matchStatus;
    });
  });

  openAddModal(): void {
    this.isEditing.set(false);
    this.formData.set({
      name: '',
      category: 'VGA',
      brand: 'ASUS',
      price: 0,
      originalPrice: 0,
      stock: 10,
      warranty: '36 tháng',
      status: 'active',
      specs: '',
    });
    this.isModalOpen.set(true);
  }

  openEditModal(product: Product): void {
    this.isEditing.set(true);
    this.formData.set({ ...product });
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  saveProduct(): void {
    const currentData = this.formData();
    if (!currentData.name || !currentData.price) {
      alert('Vui lòng điền tên linh kiện và giá bán!');
      return;
    }

    if (this.isEditing() && currentData.id) {
      this.productList.update((list) =>
        list.map((p) => (p.id === currentData.id ? ({ ...p, ...currentData } as Product) : p))
      );
    } else {
      const newProduct: Product = {
        id: `PCM-${currentData.category?.toUpperCase() || 'LINH-KIEN'}-${Math.floor(100 + Math.random() * 900)}`,
        name: currentData.name || '',
        category: currentData.category || 'VGA',
        brand: currentData.brand || 'ASUS',
        price: Number(currentData.price) || 0,
        originalPrice: Number(currentData.originalPrice) || Number(currentData.price) || 0,
        stock: Number(currentData.stock) || 0,
        warranty: currentData.warranty || '36 tháng',
        status: (Number(currentData.stock) <= 0 ? 'out_of_stock' : currentData.status) || 'active',
        specs: currentData.specs || '',
      };
      this.productList.update((list) => [newProduct, ...list]);
    }

    this.closeModal();
  }

  deleteProduct(id: string): void {
    if (confirm(`Bạn có chắc chắn muốn xóa sản phẩm mã [${id}] khỏi danh mục không?`)) {
      this.productList.update((list) => list.filter((p) => p.id !== id));
    }
  }

  toggleStatus(product: Product): void {
    const nextStatus = product.status === 'active' ? 'draft' : 'active';
    this.productList.update((list) =>
      list.map((p) => (p.id === product.id ? { ...p, status: nextStatus } : p))
    );
  }

  formatVnd(amount: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  }
}
