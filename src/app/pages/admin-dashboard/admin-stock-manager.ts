import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminProduct } from './admin-data.models';
import { AdminMockDataService } from './admin-mock-data.service';

type StockFilter = 'All stock' | 'Out of stock' | 'Low stock' | 'In stock';

@Component({
  imports: [FormsModule],
  selector: 'app-admin-stock-manager',
  templateUrl: './admin-stock-manager.html',
})
export class AdminStockManager {
  protected readonly data = inject(AdminMockDataService);
  protected readonly searchTerm = signal('');
  protected readonly stockFilter = signal<StockFilter>('All stock');
  protected readonly adjustmentAmount = signal(1);
  protected readonly feedback = signal('');

  protected readonly filteredProducts = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    return this.data.products().filter((product) => {
      const category = this.data.categories().find((item) => item.id === product.categoryId);
      const matchesSearch = !query
        || product.name.toLowerCase().includes(query)
        || (category?.name.toLowerCase().includes(query) ?? false);
      const matchesStock = this.matchesStockFilter(product);
      return matchesSearch && matchesStock;
    });
  });

  protected readonly stockSummary = computed(() => {
    const products = this.data.products();
    return {
      totalProducts: products.length,
      outOfStock: products.filter((product) => product.stock === 0).length,
      lowStock: products.filter((product) => product.stock > 0 && product.stock <= 10).length,
      units: products.reduce((total, product) => total + product.stock, 0),
    };
  });

  protected adjust(product: AdminProduct, direction: -1 | 1): void {
    const quantity = Math.floor(Number(this.adjustmentAmount()));
    if (!Number.isFinite(quantity) || quantity < 1) {
      this.feedback.set('Enter a whole number greater than zero for the stock adjustment.');
      return;
    }
    this.data.adjustStock(product.id, quantity * direction);
    this.feedback.set(`${product.name}: stock ${direction > 0 ? 'increased' : 'decreased'} by ${quantity}.`);
  }

  protected categoryName(categoryId: number): string {
    return this.data.categories().find((category) => category.id === categoryId)?.name ?? 'Uncategorized';
  }

  protected stockStatus(stock: number): string {
    if (stock === 0) return 'Out of stock';
    return stock <= 10 ? 'Low stock' : 'In stock';
  }

  protected stockClass(stock: number): string {
    if (stock === 0) return 'status-cancelled';
    return stock <= 10 ? 'status-pending' : 'status-paid';
  }

  private matchesStockFilter(product: AdminProduct): boolean {
    switch (this.stockFilter()) {
      case 'Out of stock':
        return product.stock === 0;
      case 'Low stock':
        return product.stock > 0 && product.stock <= 10;
      case 'In stock':
        return product.stock > 10;
      default:
        return true;
    }
  }
}
