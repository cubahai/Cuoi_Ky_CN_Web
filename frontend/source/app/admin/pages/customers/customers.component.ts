import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  tier: 'Diamond' | 'Gold' | 'Silver' | 'Standard';
  totalSpent: number;
  ordersCount: number;
  status: 'active' | 'blocked';
  joinDate: string;
  lastOrder: string;
  address: string;
}

@Component({
  selector: 'app-admin-customers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './customers.component.html',
  styleUrl: './customers.component.css',
})
export class AdminCustomersComponent {
  protected readonly searchQuery = signal<string>('');
  protected readonly selectedTier = signal<string>('all');
  protected readonly selectedStatus = signal<string>('all');

  protected readonly isDetailModalOpen = signal<boolean>(false);
  protected readonly viewingCustomer = signal<Customer | null>(null);

  protected readonly customerList = signal<Customer[]>([
    {
      id: 'PCM-CUST-101',
      name: 'Trần Minh Quang',
      email: 'quang.tran@gmail.com',
      phone: '0912 345 678',
      tier: 'Diamond',
      totalSpent: 124500000,
      ordersCount: 8,
      status: 'active',
      joinDate: '12/03/2025',
      lastOrder: '24/11/2026',
      address: 'Số 45, Đường Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    },
    {
      id: 'PCM-CUST-102',
      name: 'Lê Hoàng Long',
      email: 'long.le@outlook.com',
      phone: '0988 765 432',
      tier: 'Gold',
      totalSpent: 68200000,
      ordersCount: 5,
      status: 'active',
      joinDate: '15/06/2025',
      lastOrder: '24/11/2026',
      address: 'Landmark 81, 720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP. HCM',
    },
    {
      id: 'PCM-CUST-103',
      name: 'Nguyễn Tiến Đạt',
      email: 'tiendat.dev@gmail.com',
      phone: '0903 112 233',
      tier: 'Silver',
      totalSpent: 26500000,
      ordersCount: 3,
      status: 'active',
      joinDate: '01/01/2026',
      lastOrder: '24/11/2026',
      address: 'Ngõ 130 Đường Xuân Thủy, Dịch Vọng Hậu, Cầu Giấy, Hà Nội',
    },
    {
      id: 'PCM-CUST-104',
      name: 'Phạm Thuỳ Dương',
      email: 'thuyduong.design@gmail.com',
      phone: '0977 889 900',
      tier: 'Standard',
      totalSpent: 4890000,
      ordersCount: 1,
      status: 'active',
      joinDate: '24/11/2026',
      lastOrder: '24/11/2026',
      address: '280 An Dương Vương, Phường 4, Quận 5, TP. Hồ Chí Minh',
    },
    {
      id: 'PCM-CUST-105',
      name: 'Hoàng Văn Bách',
      email: 'bach.spam@yahoo.com',
      phone: '0945 000 111',
      tier: 'Standard',
      totalSpent: 0,
      ordersCount: 0,
      status: 'blocked',
      joinDate: '10/10/2026',
      lastOrder: 'Chưa có',
      address: 'Tài khoản có dấu hiệu spam đơn ảo',
    },
  ]);

  protected readonly filteredCustomers = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const tr = this.selectedTier();
    const st = this.selectedStatus();

    return this.customerList().filter((c) => {
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.id.toLowerCase().includes(q);

      const matchTier = tr === 'all' || c.tier === tr;
      const matchStatus = st === 'all' || c.status === st;

      return matchSearch && matchTier && matchStatus;
    });
  });

  openDetailModal(customer: Customer): void {
    this.viewingCustomer.set(customer);
    this.isDetailModalOpen.set(true);
  }

  closeDetailModal(): void {
    this.isDetailModalOpen.set(false);
    this.viewingCustomer.set(null);
  }

  toggleCustomerStatus(customer: Customer): void {
    const nextStatus = customer.status === 'active' ? 'blocked' : 'active';
    const actionName = nextStatus === 'blocked' ? 'khóa' : 'mở khóa';
    if (confirm(`Bạn có chắc chắn muốn ${actionName} tài khoản của ${customer.name}?`)) {
      this.customerList.update((list) =>
        list.map((c) => (c.id === customer.id ? { ...c, status: nextStatus } : c))
      );
      if (this.viewingCustomer()?.id === customer.id) {
        this.viewingCustomer.update((c) => (c ? { ...c, status: nextStatus } : null));
      }
    }
  }

  formatVnd(amount: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  }
}
