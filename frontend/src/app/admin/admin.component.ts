import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  badge?: string;
}

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class AdminComponent {
  protected readonly isSidebarCollapsed = signal<boolean>(false);
  protected readonly isMobileMenuOpen = signal<boolean>(false);
  protected readonly adminName = signal<string>('Quản trị viên');
  protected readonly adminRole = signal<string>('Super Admin');

  protected readonly navItems: NavItem[] = [
    {
      label: 'Tổng quan Dashboard',
      route: '/admin/dashboard',
      icon: 'dashboard',
    },
    {
      label: 'Quản lý Sản phẩm',
      route: '/admin/products',
      icon: 'cpu',
      badge: '1.240',
    },
    {
      label: 'Quản lý Đơn hàng',
      route: '/admin/orders',
      icon: 'orders',
      badge: '12 mới',
    },
    {
      label: 'Quản lý Khách hàng',
      route: '/admin/customers',
      icon: 'users',
    },
    {
      label: 'Quản lý Kho linh kiện',
      route: '/admin/inventory',
      icon: 'inventory',
    },
    {
      label: 'Khuyến mãi & Mã giảm',
      route: '/admin/promotions',
      icon: 'tag',
    },
    {
      label: 'Cài đặt hệ thống',
      route: '/admin/settings',
      icon: 'settings',
    },
  ];

  toggleSidebar(): void {
    this.isSidebarCollapsed.update((val) => !val);
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((val) => !val);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }
}
