import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import {
  AdminCategory,
  AdminDashboardData,
  AdminMockData,
  AdminOrder,
  AdminProduct,
} from './admin-data.models';

@Injectable({ providedIn: 'root' })
export class AdminMockDataService {
  private readonly http = inject(HttpClient);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly dashboard = signal<AdminDashboardData | null>(null);
  readonly categories = signal<AdminCategory[]>([]);
  readonly products = signal<AdminProduct[]>([]);
  readonly orders = signal<AdminOrder[]>([]);
  readonly activeCategories = computed(() => this.categories().filter((category) => category.active));

  constructor() {
    this.http.get<AdminMockData>('/mock-data/admin-data.json').subscribe({
      next: (data) => {
        this.dashboard.set(data.dashboard);
        this.categories.set(data.categories);
        this.products.set(data.products);
        this.orders.set(data.orders);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('Unable to load admin mock data.', error);
        this.loadError.set('Admin sample data could not be loaded. Refresh the page to try again.');
        this.loading.set(false);
      },
    });
  }

  addCategory(category: Omit<AdminCategory, 'id'>): void {
    this.categories.update((categories) => [
      ...categories,
      { ...category, id: this.nextId(categories) },
    ]);
  }

  updateCategory(id: number, changes: Omit<AdminCategory, 'id'>): void {
    this.categories.update((categories) =>
      categories.map((category) => category.id === id ? { ...changes, id } : category),
    );
  }

  removeCategory(id: number): void {
    this.categories.update((categories) => categories.filter((category) => category.id !== id));
  }

  addProduct(product: Omit<AdminProduct, 'id'>): void {
    this.products.update((products) => [
      ...products,
      { ...product, id: this.nextId(products) },
    ]);
  }

  updateProduct(id: number, changes: Omit<AdminProduct, 'id'>): void {
    this.products.update((products) =>
      products.map((product) => product.id === id ? { ...changes, id } : product),
    );
  }

  removeProduct(id: number): void {
    this.products.update((products) => products.filter((product) => product.id !== id));
  }

  adjustStock(id: number, change: number): void {
    this.products.update((products) =>
      products.map((product) =>
        product.id === id ? { ...product, stock: Math.max(0, product.stock + change) } : product,
      ),
    );
  }

  updateOrder(id: string, changes: Pick<AdminOrder, 'status' | 'paymentStatus'>): void {
    this.orders.update((orders) =>
      orders.map((order) => order.id === id ? { ...order, ...changes } : order),
    );
  }

  private nextId(records: readonly { id: number }[]): number {
    return records.reduce((next, record) => Math.max(next, record.id + 1), 1);
  }
}
