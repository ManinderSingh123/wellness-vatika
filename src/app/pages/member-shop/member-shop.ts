import { Component, computed, effect, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MemberCartService } from '../../services/member-cart.service';
import { AdminMockDataService } from '../admin-dashboard/admin-mock-data.service';
import { AdminProduct } from '../admin-dashboard/admin-data.models';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';
import { MemberMockDataService } from '../../services/member-mock-data.service';

@Component({
  imports: [MemberSidebar, RouterLink, NgTemplateOutlet],
  selector: 'app-member-shop',
  templateUrl: './member-shop.html',
  styleUrl: './member-shop.scss',
})
export class MemberShop {
  private readonly router = inject(Router);
  protected readonly auth = inject(MemberMockDataService);
  protected readonly catalog = inject(AdminMockDataService);
  protected readonly cart = inject(MemberCartService);
  protected readonly menuOpen = signal(false);
  protected readonly searchTerm = signal('');
  protected readonly selectedCategoryId = signal<number | 'all'>('all');

  protected readonly categories = computed(() =>
    this.catalog.categories().filter((category) => category.active),
  );

  protected readonly visibleProducts = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const categoryId = this.selectedCategoryId();
    return this.catalog.products().filter((product) => {
      const matchesCategory = categoryId === 'all' || product.categoryId === categoryId;
      const matchesQuery = !query ||
        product.name.toLowerCase().includes(query) ||
        this.categoryName(product.categoryId).toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  });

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

  protected selectCategory(categoryId: number | 'all'): void {
    this.selectedCategoryId.set(categoryId);
  }

  protected categoryName(categoryId: number): string {
    return this.catalog.categories().find((category) => category.id === categoryId)?.name ?? 'Uncategorized';
  }

  protected productsInCategory(categoryId: number): AdminProduct[] {
    return this.visibleProducts().filter((product) => product.categoryId === categoryId);
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(value);
  }

  protected productInitial(product: AdminProduct): string {
    return product.name.charAt(0).toUpperCase();
  }
}
