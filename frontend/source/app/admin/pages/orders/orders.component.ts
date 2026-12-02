import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface OrderItem {
  sku: string;
  name: string;
  price: number;
  qty: number;
}

export interface AdminOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  items: OrderItem[];
  total: number;
  paymentMethod: 'COD' | 'VNPay' | 'Chuyển khoản' | 'Ví MoMo';
  paymentStatus: 'paid' | 'unpaid';
  status: 'pending' | 'processing' | 'shipping' | 'completed' | 'cancelled';
  createdAt: string;
  notes?: string;
}

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.css',
})
export class AdminOrdersComponent {
  protected readonly searchQuery = signal<string>('');
  protected readonly selectedStatus = signal<string>('all');
  protected readonly selectedPayment = signal<string>('all');

  protected readonly isDetailModalOpen = signal<boolean>(false);
  protected readonly viewingOrder = signal<AdminOrder | null>(null);

  protected readonly orderList = signal<AdminOrder[]>([
    {
      id: 'PCM-9428',
      customerName: 'Trần Minh Quang',
      customerPhone: '0912 345 678',
      customerEmail: 'quang.tran@gmail.com',
      shippingAddress: 'Số 45, Đường Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
      items: [
        { sku: 'PCM-VGA-01', name: 'VGA ASUS ROG Strix GeForce RTX 4080 16GB', price: 34500000, qty: 1 },
        { sku: 'PCM-PSU-07', name: 'Nguồn Corsair RM850e 850W 80 Plus Gold ATX 3.0', price: 3190000, qty: 1 },
      ],
      total: 37690000,
      paymentMethod: 'Chuyển khoản',
      paymentStatus: 'paid',
      status: 'completed',
      createdAt: '24/11/2026 14:20',
      notes: 'Khách yêu cầu kiểm tra hàng trước khi nhận, bọc xốp cẩn thận.',
    },
    {
      id: 'PCM-9427',
      customerName: 'Lê Hoàng Long',
      customerPhone: '0988 765 432',
      customerEmail: 'long.le@outlook.com',
      shippingAddress: 'Tòa nhà Landmark 81, 720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP. HCM',
      items: [
        { sku: 'PCM-CPU-02', name: 'CPU Intel Core i7 14700K', price: 10890000, qty: 1 },
        { sku: 'PCM-MB-04', name: 'Mainboard MSI MAG Z790 TOMAHAWK WIFI DDR5', price: 6490000, qty: 1 },
        { sku: 'PCM-RAM-05', name: 'RAM Corsair Vengeance RGB 32GB (2x16GB) DDR5', price: 3150000, qty: 1 },
      ],
      total: 20530000,
      paymentMethod: 'VNPay',
      paymentStatus: 'paid',
      status: 'processing',
      createdAt: '24/11/2026 15:45',
      notes: 'Hẹn giao buổi chiều tối sau 18h.',
    },
    {
      id: 'PCM-9426',
      customerName: 'Nguyễn Tiến Đạt',
      customerPhone: '0903 112 233',
      customerEmail: 'tiendat.dev@gmail.com',
      shippingAddress: 'Ngõ 130 Đường Xuân Thủy, Dịch Vọng Hậu, Cầu Giấy, Hà Nội',
      items: [
        { sku: 'PCM-CPU-03', name: 'CPU AMD Ryzen 7 7800X3D', price: 11200000, qty: 1 },
      ],
      total: 11200000,
      paymentMethod: 'COD',
      paymentStatus: 'unpaid',
      status: 'shipping',
      createdAt: '24/11/2026 11:10',
      notes: 'Giao hàng Viettel Post hỏa tốc.',
    },
    {
      id: 'PCM-9425',
      customerName: 'Phạm Thuỳ Dương',
      customerPhone: '0977 889 900',
      customerEmail: 'thuyduong.design@gmail.com',
      shippingAddress: '280 An Dương Vương, Phường 4, Quận 5, TP. Hồ Chí Minh',
      items: [
        { sku: 'PCM-SSD-06', name: 'Ổ cứng SSD Samsung 990 Pro 2TB M.2 NVMe', price: 4890000, qty: 1 },
      ],
      total: 4890000,
      paymentMethod: 'COD',
      paymentStatus: 'unpaid',
      status: 'pending',
      createdAt: '24/11/2026 16:30',
      notes: 'Đơn mới tạo, cần gọi điện xác nhận trước khi đóng gói.',
    },
    {
      id: 'PCM-9424',
      customerName: 'Vũ Mạnh Cường',
      customerPhone: '0934 556 778',
      customerEmail: 'cuong.vu@gamers.vn',
      shippingAddress: 'Khu Đô Thị Ecopark, Văn Giang, Hưng Yên',
      items: [
        { sku: 'PCM-VGA-08', name: 'VGA GIGABYTE GeForce RTX 4070 SUPER GAMING OC', price: 18990000, qty: 1 },
      ],
      total: 18990000,
      paymentMethod: 'Ví MoMo',
      paymentStatus: 'unpaid',
      status: 'cancelled',
      createdAt: '23/11/2026 20:15',
      notes: 'Khách đổi ý muốn nâng cấp lên bản RTX 4080 Super.',
    },
  ]);

  protected readonly filteredOrders = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const st = this.selectedStatus();
    const pm = this.selectedPayment();

    return this.orderList().filter((o) => {
      const matchSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.customerEmail.toLowerCase().includes(q);

      const matchStatus = st === 'all' || o.status === st;
      const matchPayment = pm === 'all' || o.paymentMethod === pm;

      return matchSearch && matchStatus && matchPayment;
    });
  });

  openDetailModal(order: AdminOrder): void {
    this.viewingOrder.set(order);
    this.isDetailModalOpen.set(true);
  }

  closeDetailModal(): void {
    this.isDetailModalOpen.set(false);
    this.viewingOrder.set(null);
  }

  updateOrderStatus(orderId: string, newStatus: AdminOrder['status']): void {
    this.orderList.update((list) =>
      list.map((o) => {
        if (o.id === orderId) {
          const updated = {
            ...o,
            status: newStatus,
            paymentStatus: newStatus === 'completed' ? 'paid' : o.paymentStatus,
          };
          if (this.viewingOrder()?.id === orderId) {
            this.viewingOrder.set(updated);
          }
          return updated;
        }
        return o;
      })
    );
  }

  formatVnd(amount: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  }
}
