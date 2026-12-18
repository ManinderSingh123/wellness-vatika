import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminMockDataService } from '../admin-dashboard/admin-mock-data.service';
import { MemberCartService } from '../../services/member-cart.service';
import { MemberMockDataService } from '../../services/member-mock-data.service';

@Component({
  imports: [RouterLink],
  selector: 'app-public-shop',
  templateUrl: './public-shop.html',
  styleUrl: './public-shop.scss',
})
export class PublicShop {
  protected readonly catalog = inject(AdminMockDataService);
  protected readonly cart = inject(MemberCartService);
  private readonly members = inject(MemberMockDataService);
  protected readonly searchTerm = signal('');
  protected readonly sponsorId = signal('');
  protected readonly selectedCategoryId = signal<number | 'all'>('all');
  protected readonly checkoutNotice = signal('');
  protected readonly qrOpen = signal(false);
  protected readonly customerName = signal('');
  protected readonly customerEmail = signal('');
  protected readonly customerMobile = signal('');

  protected readonly categories = computed(() => this.catalog.categories().filter((category) => category.active));
  protected readonly products = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const categoryId = this.selectedCategoryId();
    return this.catalog.products().filter((product) =>
      (categoryId === 'all' || product.categoryId === categoryId) &&
      (!query || product.name.toLowerCase().includes(query) || this.categoryName(product.categoryId).toLowerCase().includes(query)),
    );
  });

  protected categoryName(categoryId: number): string {
    return this.catalog.categories().find((category) => category.id === categoryId)?.name ?? 'Uncategorized';
  }

  protected selectCategory(categoryId: number | 'all'): void {
    this.selectedCategoryId.set(categoryId);
  }

  protected addToBag(product: Parameters<MemberCartService['add']>[0]): void {
    if (this.catalog.categories().find((category) => category.slug === 'full-store')?.id === product.categoryId) {
      this.cart.clear();
    }
    this.cart.add(product);
  }

  protected sponsorValid(): boolean {
    const sponsorId = this.sponsorId().trim();
    return !!sponsorId && this.members.members().some((member) => member.memberId === sponsorId);
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);
  }

  protected checkout(): void {
    if (!this.sponsorValid()) {
      this.checkoutNotice.set('Enter a valid Sponsor ID before checkout.');
      return;
    }
    if (this.cart.items().length === 0) {
      this.checkoutNotice.set('Add at least one product to your bag.');
      return;
    }
    if (!this.customerName().trim() || !this.customerEmail().trim() || !this.customerMobile().trim()) {
      this.checkoutNotice.set('Enter name, email and mobile before payment.');
      return;
    }
    this.checkoutNotice.set('');
    this.qrOpen.set(true);
  }

  protected cancelPayment(): void {
    this.qrOpen.set(false);
  }

  protected confirmPayment(): void {
    const fullStoreCategoryId = this.catalog.categories().find((category) => category.slug === 'full-store')?.id;
    const fullStorePurchase = this.cart.items().some((line) => line.product.categoryId === fullStoreCategoryId);
    this.members.addCompletedPurchase({
      memberId: `PUBLIC-${Date.now()}`,
      amount: this.cart.total(),
      items: this.cart.items().map((line) => `${line.product.name} × ${line.quantity}`),
      commissionScope: fullStorePurchase ? 'FullStore' : 'NetworkLevels',
      sponsorId: this.sponsorId().trim(),
    });
    this.cart.clear();
    this.qrOpen.set(false);
    this.checkoutNotice.set('Demo payment confirmed. Purchase recorded for sponsor ' + this.sponsorId().trim() + '.');
  }
}
