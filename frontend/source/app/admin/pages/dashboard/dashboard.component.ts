import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

interface KpiCard {
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  icon: string;
}

interface RecentOrder {
  id: string;
  customer: string;
  items: string;
  total: string;
  status: 'completed' | 'processing' | 'pending';
  date: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class AdminDashboardComponent {
  protected readonly kpiList = signal<KpiCard[]>([
    {
      title: 'Doanh thu hôm nay',
      value: '142.850.000 đ',
      change: '+14.2% so với hôm qua',
      isPositive: true,
      icon: 'revenue',
    },
    {
      title: 'Đơn hàng mới',
      value: '28 đơn',
      change: '+5 đơn chờ xử lý',
      isPositive: true,
      icon: 'order',
    },
    {
      title: 'Linh kiện sắp hết hàng',
      value: '6 sản phẩm',
      change: 'RTX 4070 Super, i7 14700K',
      isPositive: false,
      icon: 'warning',
    },
    {
      title: 'Khách hàng mới',
      value: '19 thành viên',
      change: '+8% tuần này',
      isPositive: true,
      icon: 'user',
    },
  ]);

  protected readonly recentOrders = signal<RecentOrder[]>([
    {
      id: 'PCM-9428',
      customer: 'Trần Minh Quang',
      items: 'VGA ASUS ROG Strix RTX 4080 16GB, Nguồn Corsair RM850e',
      total: '34.500.000 đ',
      status: 'completed',
      date: 'Vừa xong',
    },
    {
      id: 'PCM-9427',
      customer: 'Lê Hoàng Long',
      items: 'CPU Intel Core i7 14700K, Mainboard MSI Z790 Tomahawk',
      total: '18.200.000 đ',
      status: 'processing',
      date: '15 phút trước',
    },
    {
      id: 'PCM-9426',
      customer: 'Nguyễn Tiến Đạt',
      items: 'RAM Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz',
      total: '3.150.000 đ',
      status: 'completed',
      date: '42 phút trước',
    },
    {
      id: 'PCM-9425',
      customer: 'Phạm Thuỳ Dương',
      items: 'SSD Samsung 990 Pro 2TB NVMe PCIe 4.0',
      total: '4.850.000 đ',
      status: 'pending',
      date: '1 giờ trước',
    },
  ]);
}
