import { Routes } from '@angular/router';

import {
  StorefrontLayoutComponent
} from './layouts/storefront-layout/storefront-layout.component';

export const routes: Routes = [

  {
    path: '',
    component: StorefrontLayoutComponent,

    children: [

      // Trang chủ
      {
        path: '',
        pathMatch: 'full',

        title: 'PcMarket — Linh kiện PC chính hãng',

        loadComponent: () =>
          import(
            './features/home/home.component'
          ).then(m => m.HomeComponent),
      },

      // Danh sách sản phẩm
      {
        path: 'products',
        pathMatch: 'full',

        title: 'Sản phẩm | PcMarket',

        loadComponent: () =>
          import(
            './features/home/home.component'
          ).then(m => m.HomeComponent),
      },

      // Chi tiết sản phẩm
      {
        path: 'products/:id',

        title: 'Chi tiết sản phẩm | PcMarket',

        loadComponent: () =>
          import(
            './features/product-detail/product-detail.component'
          ).then(m => m.ProductDetailComponent),
      },

      // Trang đặt hàng
      {
        path: 'checkout',

        title: 'Đặt hàng | PcMarket',

        loadComponent: () =>
          import(
            './features/checkout/checkout.component'
          ).then(m => m.CheckoutComponent),
      },

      // Thông tin cá nhân
      {
        path: 'profile',

        title: 'Thông tin cá nhân | PcMarket',

        loadComponent: () =>
          import(
            './features/auth/profile/profile.component'
          ).then(m => m.ProfileComponent),
      },

    ],

  },

  // Đăng nhập
  {
    path: 'login',

    title: 'Đăng nhập | PcMarket',

    loadComponent: () =>
      import(
        './features/auth/login/login.component'
      ).then(m => m.LoginComponent),
  },

  // Đăng ký
  {
    path: 'register',

    title: 'Đăng ký tài khoản | PcMarket',

    loadComponent: () =>
      import(
        './features/auth/register/register.component'
      ).then(m => m.RegisterComponent),
  },

  {
    path: 'index',
    redirectTo: '',
    pathMatch: 'full',
  },

  {
    path: 'home',
    redirectTo: '',
    pathMatch: 'full',
  },

  // Trang quản trị
  {
    path: 'admin',

    loadChildren: () =>
      import(
        './admin/admin.routes'
      ).then(m => m.ADMIN_ROUTES),
  },

  {
    path: '**',
    redirectTo: '',
  },

];