import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { AdminMockDataService } from '../admin-dashboard/admin-mock-data.service';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';
import { MemberMockDataService } from '../../services/member-mock-data.service';
import { MemberCartService } from '../../services/member-cart.service';

@Component({
  imports: [MemberSidebar, RouterLink],
  selector: 'app-member-product',
  templateUrl: './member-product.html',
  styleUrl: './member-product.scss',
})
export class MemberProduct {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly auth = inject(MemberMockDataService);
  protected readonly catalog = inject(AdminMockDataService);
  protected readonly cart = inject(MemberCartService);
  protected readonly menuOpen = signal(false);
  protected readonly quantity = signal(1);
  protected readonly added = signal(false);
  private readonly productId = toSignal(
    this.route.paramMap.pipe(map((params) => Number(params.get('id')))),
    { initialValue: 0 },
  );

  protected readonly product = computed(() =>
    this.catalog.products().find((item) => item.id === this.productId()),
  );

  constructor() {
    effect(() => {
      if (!this.auth.loading() && !this.auth.currentUser()) {
        void this.router.navigate(['/login']);
      }
    });
  }

  protected setMenuOpen(isOpen: boolean): void {
    this.menuOpen.set(isOpen);
  }

  protected changeQuantity(change: number): void {
    const product = this.product();
    const maximum = product?.stock && product.stock > 0 ? product.stock : 1;
    this.quantity.update((current) => Math.max(1, Math.min(maximum, current + change)));
  }

  protected setQuantity(value: string): void {
    const product = this.product();
    const maximum = product?.stock && product.stock > 0 ? product.stock : 1;
    const parsed = Number(value);
    this.quantity.set(Number.isFinite(parsed) ? Math.max(1, Math.min(maximum, parsed)) : 1);
  }

  protected addToBag(): void {
    const product = this.product();
    if (!product || product.stock <= 0) return;
    this.cart.add(product, this.quantity());
    this.added.set(true);
  }

  protected categoryName(): string {
    const product = this.product();
    return this.catalog.categories().find((category) => category.id === product?.categoryId)?.name ?? 'Wellness';
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(value);
  }

  protected productInitial(): string {
    return this.product()?.name.charAt(0).toUpperCase() ?? 'W';
  }
}
