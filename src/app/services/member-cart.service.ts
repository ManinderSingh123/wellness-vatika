import { Injectable, computed, signal } from '@angular/core';
import { AdminProduct } from '../pages/admin-dashboard/admin-data.models';

export interface CartLine {
  product: AdminProduct;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class MemberCartService {
  private readonly lines = signal<CartLine[]>([]);
  readonly items = this.lines.asReadonly();
  readonly itemCount = computed(() =>
    this.lines().reduce((total, line) => total + line.quantity, 0),
  );
  readonly total = computed(() =>
    this.lines().reduce((sum, line) => sum + line.product.price * line.quantity, 0),
  );

  add(product: AdminProduct, quantity = 1): void {
    this.lines.update((lines) => {
      const existing = lines.find((line) => line.product.id === product.id);
      if (existing) {
        return lines.map((line) =>
          line.product.id === product.id
            ? { ...line, quantity: line.quantity + quantity }
            : line,
        );
      }
      return [...lines, { product, quantity }];
    });
  }

  setQuantity(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.remove(productId);
      return;
    }
    this.lines.update((lines) =>
      lines.map((line) =>
        line.product.id === productId ? { ...line, quantity } : line,
      ),
    );
  }

  remove(productId: number): void {
    this.lines.update((lines) => lines.filter((line) => line.product.id !== productId));
  }

  clear(): void {
    this.lines.set([]);
  }
}
