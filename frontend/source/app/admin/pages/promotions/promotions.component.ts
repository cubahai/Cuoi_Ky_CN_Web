import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface Promotion {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed' | 'freeship';
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'expired' | 'paused';
}

@Component({
  selector: 'app-admin-promotions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './promotions.component.html',
  styleUrl: './promotions.component.css',
})
export class AdminPromotionsComponent {
  protected readonly searchQuery = signal<string>('');
  protected readonly selectedStatus = signal<string>('all');
  protected readonly isModalOpen = signal<boolean>(false);

  protected readonly formData = signal<Partial<Promotion>>({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderValue: 5000000,
    maxDiscount: 1000000,
    usageLimit: 100,
    startDate: '2026-11-24',
    endDate: '2026-12-31',
    status: 'active',
  });

  protected readonly promoList = signal<Promotion[]>([
    {
      id: 'PRM-001',
      code: 'PCMARKET10',
      description: 'Giảm 10% tối đa 1.000.000đ cho đơn linh kiện từ 5.000.000đ',
      discountType: 'percentage',
      discountValue: 10,
      minOrderValue: 5000000,
      maxDiscount: 1000000,
      usageLimit: 200,
      usedCount: 142,
      startDate: '01/11/2026',
      endDate: '30/11/2026',
      status: 'active',
    },
    {
      id: 'PRM-002',
      code: 'GAMING2026',
      description: 'Giảm trực tiếp 500.000đ cho dàn PC ráp sẵn hoặc Combo CPU + VGA',
      discountType: 'fixed',
      discountValue: 500000,
      minOrderValue: 15000000,
      usageLimit: 100,
      usedCount: 78,
      startDate: '10/11/2026',
      endDate: '15/12/2026',
      status: 'active',
    },
    {
      id: 'PRM-003',
      code: 'FREESHIPVIP',
      description: 'Miễn phí giao hàng hỏa tốc toàn quốc cho khách hạng Gold & Diamond',
      discountType: 'freeship',
      discountValue: 150000,
      minOrderValue: 2000000,
      usageLimit: 500,
      usedCount: 310,
      startDate: '01/01/2026',
      endDate: '31/12/2026',
      status: 'active',
    },
    {
      id: 'PRM-004',
      code: 'INTELGEN14',
      description: 'Ưu đãi 800.000đ khi nâng cấp CPU Intel Gen 14th',
      discountType: 'fixed',
      discountValue: 800000,
      minOrderValue: 9000000,
      usageLimit: 50,
      usedCount: 50,
      startDate: '01/10/2026',
      endDate: '31/10/2026',
      status: 'expired',
    },
    {
      id: 'PRM-005',
      code: 'FLASHSALE-VGA',
      description: 'Flash sale giảm 1.500.000đ cho dòng card RTX 4070 Super',
      discountType: 'fixed',
      discountValue: 1500000,
      minOrderValue: 18000000,
      usageLimit: 30,
      usedCount: 12,
      startDate: '20/11/2026',
      endDate: '28/11/2026',
      status: 'paused',
    },
  ]);

  protected readonly filteredPromos = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const st = this.selectedStatus();

    return this.promoList().filter((p) => {
      const matchSearch =
        !q ||
        p.code.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);

      const matchStatus = st === 'all' || p.status === st;

      return matchSearch && matchStatus;
    });
  });

  openAddModal(): void {
    this.formData.set({
      code: '',
      description: '',
      discountType: 'percentage',
      discountValue: 10,
      minOrderValue: 3000000,
      maxDiscount: 500000,
      usageLimit: 100,
      startDate: '2026-11-24',
      endDate: '2026-12-31',
      status: 'active',
    });
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  savePromotion(): void {
    const data = this.formData();
    if (!data.code || !data.discountValue) {
      alert('Vui lòng nhập mã code và giá trị giảm!');
      return;
    }

    const newPromo: Promotion = {
      id: `PRM-${Math.floor(100 + Math.random() * 900)}`,
      code: (data.code || '').toUpperCase().trim(),
      description: data.description || 'Ưu đãi linh kiện PcMarket',
      discountType: data.discountType || 'percentage',
      discountValue: Number(data.discountValue) || 0,
      minOrderValue: Number(data.minOrderValue) || 0,
      maxDiscount: Number(data.maxDiscount) || undefined,
      usageLimit: Number(data.usageLimit) || 100,
      usedCount: 0,
      startDate: data.startDate || 'Hôm nay',
      endDate: data.endDate || 'Vô thời hạn',
      status: data.status || 'active',
    };

    this.promoList.update((list) => [newPromo, ...list]);
    this.closeModal();
  }

  toggleStatus(promo: Promotion): void {
    const nextStatus = promo.status === 'active' ? 'paused' : 'active';
    this.promoList.update((list) =>
      list.map((p) => (p.id === promo.id ? { ...p, status: nextStatus } : p))
    );
  }

  deletePromotion(id: string): void {
    if (confirm('Bạn có chắc muốn xóa mã voucher này?')) {
      this.promoList.update((list) => list.filter((p) => p.id !== id));
    }
  }

  formatVnd(amount: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  }
}
