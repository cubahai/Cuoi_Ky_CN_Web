import { Routes } from '@angular/router';
import { AdminComponent } from './admin.component';
import { AdminDashboardComponent } from './pages/dashboard/dashboard.component';
import { AdminProductsComponent } from './pages/products/products.component';
import { AdminOrdersComponent } from './pages/orders/orders.component';
import { AdminCustomersComponent } from './pages/customers/customers.component';
import { AdminInventoryComponent } from './pages/inventory/inventory.component';
import { AdminPromotionsComponent } from './pages/promotions/promotions.component';
import { AdminSettingsComponent } from './pages/settings/settings.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminComponent,
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        component: AdminDashboardComponent,
        title: 'Tổng quan | PcMarket Admin',
      },
      {
        path: 'products',
        component: AdminProductsComponent,
        title: 'Quản lý Sản phẩm & Linh kiện | PcMarket Admin',
      },
      {
        path: 'orders',
        component: AdminOrdersComponent,
        title: 'Quản lý Đơn hàng | PcMarket Admin',
      },
      {
        path: 'customers',
        component: AdminCustomersComponent,
        title: 'Quản lý Khách hàng | PcMarket Admin',
      },
      {
        path: 'inventory',
        component: AdminInventoryComponent,
        title: 'Quản lý Kho & Tồn kho | PcMarket Admin',
      },
      {
        path: 'promotions',
        component: AdminPromotionsComponent,
        title: 'Khuyến mãi & Voucher | PcMarket Admin',
      },
      {
        path: 'settings',
        component: AdminSettingsComponent,
        title: 'Cài đặt hệ thống | PcMarket Admin',
      },
    ],
  },
];
