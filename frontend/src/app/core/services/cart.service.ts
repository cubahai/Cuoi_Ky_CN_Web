import { Injectable, computed, signal } from '@angular/core';
import { Product } from '../../admin/pages/products/products.component';

export interface CartItem {
  product: Product;
  quantity: number;
}

const CART_STORAGE_KEY = 'pcmarket_cart_v1';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly itemsSignal = signal<CartItem[]>(this.loadFromStorage());
  readonly isDrawerOpen = signal<boolean>(false);

  readonly items = this.itemsSignal.asReadonly();

  readonly totalItems = computed(() =>
    this.itemsSignal().reduce((sum, item) => sum + item.quantity, 0)
  );

  readonly subtotal = computed(() =>
    this.itemsSignal().reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  );

  openDrawer(): void {
    this.isDrawerOpen.set(true);
  }

  closeDrawer(): void {
    this.isDrawerOpen.set(false);
  }

  toggleDrawer(): void {
    this.isDrawerOpen.update((open) => !open);
  }

  addItem(product: Product, quantity = 1): void {
    if (product.stock <= 0) return;

    this.itemsSignal.update((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, product.stock);
        return current.map((item) =>
          item.product.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [...current, { product, quantity: Math.min(quantity, product.stock) }];
    });
    this.saveToStorage();
  }

  updateQuantity(productId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }

    this.itemsSignal.update((current) =>
      current.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(quantity, item.product.stock) }
          : item
      )
    );
    this.saveToStorage();
  }

  removeItem(productId: string): void {
    this.itemsSignal.update((current) =>
      current.filter((item) => item.product.id !== productId)
    );
    this.saveToStorage();
  }

  clear(): void {
    this.itemsSignal.set([]);
    this.saveToStorage();
  }

  private loadFromStorage(): CartItem[] {
    try {
      if (typeof localStorage === 'undefined') return [];
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(this.itemsSignal()));
    } catch {
      // Ignore storage quota errors
    }
  }
}
