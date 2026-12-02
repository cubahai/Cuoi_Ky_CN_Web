import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-storefront-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './storefront-layout.component.html',
  styleUrl: './storefront-layout.component.css',
})
export class StorefrontLayoutComponent {
  protected readonly cartService = inject(CartService);

  protected readonly isMobileMenuOpen = signal<boolean>(false);
  protected readonly headerSearch = signal<string>('');
  protected readonly checkoutNotice = signal<string>('');

  protected readonly navCategories = [
    { label: 'CPU', category: 'CPU' },
    { label: 'VGA', category: 'VGA' },
    { label: 'Mainboard', category: 'Mainboard' },
    { label: 'RAM', category: 'RAM' },
    { label: 'SSD', category: 'SSD' },
    { label: 'PSU', category: 'PSU' },
    { label: 'Case', category: 'Case' },
    { label: 'Màn hình', category: 'Màn hình' },
  ];

  protected toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((v) => !v);
  }

  protected closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  protected scrollToSection(sectionId: string, category?: string): void {
    this.closeMobileMenu();
    if (category) {
      window.dispatchEvent(new CustomEvent('pcmarket:select-category', { detail: category }));
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  protected onHeaderSearchSubmit(): void {
    const q = this.headerSearch().trim();
    window.dispatchEvent(new CustomEvent('pcmarket:search', { detail: q }));
    this.scrollToSection('catalog-section');
  }

  protected formatVnd(amount: number): string {
    return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
  }

  protected handleDemoCheckout(): void {
    this.checkoutNotice.set(
      'Tính năng thanh toán đang ở giai đoạn Storefront Demo. Bạn có thể quản lý đơn hàng tại trang Admin.'
    );
    setTimeout(() => this.checkoutNotice.set(''), 5000);
  }
}
