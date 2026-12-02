import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface InventoryItem {
  sku: string;
  name: string;
  category: string;
  location: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unitCost: number;
  supplier: string;
  lastRestocked: string;
}

@Component({
  selector: 'app-admin-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './inventory.component.html',
  styleUrl: './inventory.component.css',
})
export class AdminInventoryComponent {
  protected readonly searchQuery = signal<string>('');
  protected readonly selectedCategory = signal<string>('all');
  protected readonly selectedStockStatus = signal<string>('all');

  protected readonly isStockInModalOpen = signal<boolean>(false);
  protected readonly stockInForm = signal<{
    sku: string;
    quantity: number;
    unitCost: number;
    supplier: string;
    notes: string;
  }>({
    sku: 'PCM-VGA-01',
    quantity: 10,
    unitCost: 31000000,
    supplier: 'Viễn Sơn Distribution',
    notes: '',
  });

  protected readonly inventoryList = signal<InventoryItem[]>([
    {
      sku: 'PCM-VGA-01',
      name: 'VGA ASUS ROG Strix GeForce RTX 4080 16GB GDDR6X',
      category: 'VGA',
      location: 'Kệ VGA-A1, Kho Tân Bình',
      currentStock: 8,
      minStock: 5,
      maxStock: 25,
      unitCost: 31000000,
      supplier: 'Viễn Sơn Distribution',
      lastRestocked: '18/11/2026',
    },
    {
      sku: 'PCM-CPU-02',
      name: 'CPU Intel Core i7 14700K (20 nhân, 28 luồng)',
      category: 'CPU',
      location: 'Kệ CPU-B2, Kho Tân Bình',
      currentStock: 15,
      minStock: 8,
      maxStock: 40,
      unitCost: 9800000,
      supplier: 'Synnex FPT',
      lastRestocked: '15/11/2026',
    },
    {
      sku: 'PCM-CPU-03',
      name: 'CPU AMD Ryzen 7 7800X3D (3D V-Cache)',
      category: 'CPU',
      location: 'Kệ CPU-B3, Kho Tân Bình',
      currentStock: 4,
      minStock: 6,
      maxStock: 30,
      unitCost: 10100000,
      supplier: 'Thùy Linh Distribution',
      lastRestocked: '10/11/2026',
    },
    {
      sku: 'PCM-MB-04',
      name: 'Mainboard MSI MAG Z790 TOMAHAWK WIFI DDR5',
      category: 'Mainboard',
      location: 'Kệ MB-C1, Kho Tân Bình',
      currentStock: 12,
      minStock: 5,
      maxStock: 20,
      unitCost: 5800000,
      supplier: 'Mai Hoàng Distribution',
      lastRestocked: '20/11/2026',
    },
    {
      sku: 'PCM-RAM-05',
      name: 'RAM Corsair Vengeance RGB 32GB (2x16GB) DDR5',
      category: 'RAM',
      location: 'Kệ RAM-D1, Kho Tân Bình',
      currentStock: 22,
      minStock: 10,
      maxStock: 50,
      unitCost: 2800000,
      supplier: 'KTC Distribution',
      lastRestocked: '22/11/2026',
    },
    {
      sku: 'PCM-SSD-06',
      name: 'Ổ cứng SSD Samsung 990 Pro 2TB M.2 NVMe',
      category: 'SSD',
      location: 'Kệ SSD-E2, Kho Tân Bình',
      currentStock: 0,
      minStock: 10,
      maxStock: 40,
      unitCost: 4300000,
      supplier: 'Ánh Minh Cường (AMC)',
      lastRestocked: '05/11/2026',
    },
    {
      sku: 'PCM-PSU-07',
      name: 'Nguồn máy tính Corsair RM850e 850W 80 Plus Gold',
      category: 'PSU',
      location: 'Kệ PSU-F1, Kho Tân Bình',
      currentStock: 10,
      minStock: 5,
      maxStock: 25,
      unitCost: 2850000,
      supplier: 'KTC Distribution',
      lastRestocked: '12/11/2026',
    },
    {
      sku: 'PCM-VGA-08',
      name: 'VGA GIGABYTE GeForce RTX 4070 SUPER GAMING OC 12G',
      category: 'VGA',
      location: 'Kệ VGA-A3, Kho Tân Bình',
      currentStock: 2,
      minStock: 5,
      maxStock: 20,
      unitCost: 17100000,
      supplier: 'Thủy Linh Distribution',
      lastRestocked: '14/11/2026',
    },
  ]);

  protected readonly totalInventoryValue = computed(() =>
    this.inventoryList().reduce((sum, item) => sum + item.currentStock * item.unitCost, 0)
  );

  protected readonly totalStockCount = computed(() =>
    this.inventoryList().reduce((sum, item) => sum + item.currentStock, 0)
  );

  protected readonly lowStockItems = computed(() =>
    this.inventoryList().filter((item) => item.currentStock > 0 && item.currentStock <= item.minStock)
  );

  protected readonly outOfStockItems = computed(() =>
    this.inventoryList().filter((item) => item.currentStock === 0)
  );

  protected readonly filteredInventory = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const cat = this.selectedCategory();
    const st = this.selectedStockStatus();

    return this.inventoryList().filter((item) => {
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q);

      const matchCat = cat === 'all' || item.category === cat;

      let matchStatus = true;
      if (st === 'out') {
        matchStatus = item.currentStock === 0;
      } else if (st === 'low') {
        matchStatus = item.currentStock > 0 && item.currentStock <= item.minStock;
      } else if (st === 'normal') {
        matchStatus = item.currentStock > item.minStock;
      }

      return matchSearch && matchCat && matchStatus;
    });
  });

  openStockInModal(item?: InventoryItem): void {
    if (item) {
      this.stockInForm.set({
        sku: item.sku,
        quantity: 10,
        unitCost: item.unitCost,
        supplier: item.supplier,
        notes: '',
      });
    }
    this.isStockInModalOpen.set(true);
  }

  closeStockInModal(): void {
    this.isStockInModalOpen.set(false);
  }

  submitStockIn(): void {
    const form = this.stockInForm();
    if (!form.sku || form.quantity <= 0) {
      alert('Vui lòng chọn linh kiện và nhập số lượng lớn hơn 0!');
      return;
    }

    this.inventoryList.update((list) =>
      list.map((item) => {
        if (item.sku === form.sku) {
          return {
            ...item,
            currentStock: item.currentStock + Number(form.quantity),
            unitCost: Number(form.unitCost) || item.unitCost,
            supplier: form.supplier || item.supplier,
            lastRestocked: 'Hôm nay',
          };
        }
        return item;
      })
    );

    alert(`Đã nhập thêm ${form.quantity} sản phẩm cho SKU [${form.sku}] vào kho thành công!`);
    this.closeStockInModal();
  }

  formatVnd(amount: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  }
}
