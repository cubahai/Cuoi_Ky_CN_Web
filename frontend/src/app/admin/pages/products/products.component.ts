import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
// Lưu ý: Nếu tên file của bạn là product.service.ts (không có 's'), hãy bỏ chữ 's' ở cuối đường dẫn dưới
import { ProductService } from '../../../core/services/product.services';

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
export class AdminProductsComponent implements OnInit {
  private readonly productService = inject(ProductService);

  protected readonly searchQuery = signal<string>('');
  protected readonly selectedCategory = signal<string>('all');
  protected readonly selectedBrand = signal<string>('all');
  protected readonly selectedStatus = signal<string>('all');
  
  protected readonly isLoading = signal<boolean>(false);
  protected readonly isModalOpen = signal<boolean>(false);
  protected readonly isEditing = signal<boolean>(false);
  protected readonly isUploadingImage = signal<boolean>(false);
  protected readonly uploadError = signal<string>('');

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
    imageUrl: '',
  });

  // Khởi tạo mảng rỗng, dữ liệu sẽ được tải từ PostgreSQL qua API
  protected readonly productList = signal<Product[]>([]);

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
        (p.specs && p.specs.toLowerCase().includes(q));

      const matchCat = cat === 'all' || p.category === cat;
      const matchBrand = br === 'all' || p.brand === br;
      const matchStatus = st === 'all' || p.status === st;

      return matchSearch && matchCat && matchBrand && matchStatus;
    });
  });

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading.set(true);
    this.productService.getProducts().subscribe({
      next: (res) => {
        this.productList.set(res.data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Lỗi tải sản phẩm:', err);
        this.isLoading.set(false);
      },
    });
  }

  openAddModal(): void {
    this.isEditing.set(false);
    this.uploadError.set('');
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
      imageUrl: '',
    });
    this.isModalOpen.set(true);
  }

  openEditModal(product: Product): void {
    this.isEditing.set(true);
    this.uploadError.set('');
    this.formData.set({ ...product, imageUrl: product.imageUrl || '' });
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.uploadError.set('');
  }

  onImageFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      this.uploadError.set('Chỉ hỗ trợ file ảnh JPG, PNG, WEBP hoặc GIF.');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.uploadError.set('Dung lượng ảnh tối đa là 5MB.');
      input.value = '';
      return;
    }

    this.uploadError.set('');
    this.isUploadingImage.set(true);

    this.productService.uploadImage(file).subscribe({
      next: (res) => {
        this.formData.update((prev) => ({
          ...prev,
          imageUrl: res.data.imageUrl,
        }));
        this.isUploadingImage.set(false);
        input.value = '';
      },
      error: (err) => {
        console.error('Lỗi tải ảnh sản phẩm:', err);
        this.uploadError.set(err?.error?.message || 'Tải ảnh lên thất bại. Vui lòng thử lại.');
        this.isUploadingImage.set(false);
        input.value = '';
      },
    });
  }

  removeImage(): void {
    this.uploadError.set('');
    this.formData.update((prev) => ({ ...prev, imageUrl: '' }));
  }

  saveProduct(): void {
    const currentData = this.formData();
    if (!currentData.name || !currentData.price) {
      alert('Vui lòng điền tên linh kiện và giá bán!');
      return;
    }

    if (this.isEditing() && currentData.id) {
      // Gọi API cập nhật sản phẩm trong Database
      this.productService.updateProduct(currentData.id, currentData).subscribe({
        next: (res) => {
          this.productList.update((list) =>
            list.map((p) => (p.id === currentData.id ? res.data : p))
          );
          this.closeModal();
        },
        error: (err) => {
          console.error('Lỗi cập nhật sản phẩm:', err);
          alert('Cập nhật sản phẩm thất bại!');
        },
      });
    } else {
      // Chuẩn bị payload tạo mới (giữ nguyên quy tắc sinh mã PCM-... của bạn)
      const payload: Partial<Product> = {
        id: `PCM-${currentData.category?.toUpperCase() || 'LK'}-${Math.floor(100 + Math.random() * 900)}`,
        name: currentData.name,
        category: currentData.category || 'VGA',
        brand: currentData.brand || 'ASUS',
        price: Number(currentData.price) || 0,
        originalPrice: Number(currentData.originalPrice) || Number(currentData.price) || 0,
        stock: Number(currentData.stock) || 0,
        warranty: currentData.warranty || '36 tháng',
        status: (Number(currentData.stock) <= 0 ? 'out_of_stock' : currentData.status) || 'active',
        specs: currentData.specs || '',
        imageUrl: currentData.imageUrl?.trim() || '',
      };

      // Gọi API lưu sản phẩm mới vào Database
      this.productService.createProduct(payload).subscribe({
        next: (res) => {
          this.productList.update((list) => [res.data, ...list]);
          this.closeModal();
        },
        error: (err) => {
          console.error('Lỗi thêm sản phẩm:', err);
          alert('Thêm sản phẩm thất bại!');
        },
      });
    }
  }

  deleteProduct(id: string): void {
    if (confirm(`Bạn có chắc chắn muốn xóa sản phẩm mã [${id}] khỏi danh mục không?`)) {
      this.productService.deleteProduct(id).subscribe({
        next: () => {
          this.productList.update((list) => list.filter((p) => p.id !== id));
        },
        error: (err) => {
          console.error('Lỗi xóa sản phẩm:', err);
          alert('Xóa sản phẩm thất bại!');
        },
      });
    }
  }

  toggleStatus(product: Product): void {
    const nextStatus = product.status === 'active' ? 'draft' : 'active';
    this.productService.updateProduct(product.id, { ...product, status: nextStatus }).subscribe({
      next: (res) => {
        this.productList.update((list) =>
          list.map((p) => (p.id === product.id ? res.data : p))
        );
      },
      error: (err) => {
        console.error('Lỗi đổi trạng thái:', err);
      },
    });
  }

  formatVnd(amount: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  }
}