import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.css',
})
export class AdminSettingsComponent {
  protected readonly activeTab = signal<'general' | 'payment' | 'shipping' | 'notifications' | 'security'>('general');
  protected readonly isSavedSuccess = signal<boolean>(false);

  // General Settings
  protected readonly storeSettings = signal({
    storeName: 'PcMarket - Siêu Thị Máy Tính & Linh Kiện Chính Hãng',
    slogan: 'Nâng tầm hiệu năng - Trải nghiệm đỉnh cao',
    hotline: '1900 8888',
    email: 'support@pcmarket.vn',
    showroom: '280 An Dương Vương, Phường 4, Quận 5, TP. Hồ Chí Minh',
    businessHours: '08:00 - 21:30 (Thứ 2 - Chủ Nhật)',
    taxCode: '0318999888',
  });

  // Payment Settings
  protected readonly paymentSettings = signal({
    enableCod: true,
    enableBankTransfer: true,
    bankName: 'Vietcombank - CN Tân Bình',
    bankAccount: '1029384756',
    bankOwner: 'CONG TY CP THUONG MAI DIEN TU PCMARKET',
    enableVNPay: true,
    vnpayTmnCode: 'PCMARKET_VNPAY',
    enableMoMo: false,
  });

  // Shipping Settings
  protected readonly shippingSettings = signal({
    enableExpress: true,
    expressFee: 50000,
    enableStandard: true,
    standardFee: 30000,
    freeShipThreshold: 3000000,
    defaultCarrier: 'Giao Hàng Nhanh (GHN)',
  });

  // Notification Settings
  protected readonly notificationSettings = signal({
    notifyNewOrderEmail: true,
    notifyLowStockEmail: true,
    notifyTelegramBot: true,
    telegramChatId: '-1002938475',
  });

  setTab(tab: 'general' | 'payment' | 'shipping' | 'notifications' | 'security'): void {
    this.activeTab.set(tab);
    this.isSavedSuccess.set(false);
  }

  saveAllSettings(): void {
    this.isSavedSuccess.set(true);
    setTimeout(() => {
      this.isSavedSuccess.set(false);
    }, 4000);
  }
}
