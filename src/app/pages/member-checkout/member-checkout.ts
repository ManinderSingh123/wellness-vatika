import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';
import { MemberCartService } from '../../services/member-cart.service';
import { MemberMockDataService } from '../../services/member-mock-data.service';
import { AdminMockDataService } from '../admin-dashboard/admin-mock-data.service';

@Component({
  imports: [MemberSidebar, RouterLink, FormsModule],
  selector: 'app-member-checkout',
  templateUrl: './member-checkout.html',
  styleUrl: './member-checkout.scss',
})
export class MemberCheckout {
  protected readonly cart = inject(MemberCartService);
  protected readonly auth = inject(MemberMockDataService);
  private readonly catalog = inject(AdminMockDataService);
  protected readonly menuOpen = signal(false);
  protected readonly couponCode = signal('');
  protected readonly couponMessage = signal('');
  protected readonly orderMessage = signal('');
  protected readonly qrPopupOpen = signal(false);
  protected readonly demoPaymentConfirmed = signal(false);

  protected readonly address = {
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
  };

  constructor() {
    const member = this.auth.currentUser();
    this.address.fullName = member?.name ?? '';
  }

  protected setMenuOpen(isOpen: boolean): void {
    this.menuOpen.set(isOpen);
  }

  protected applyCoupon(): void {
    this.couponMessage.set(
      this.couponCode().trim()
        ? 'Coupon validation will be available when checkout is connected.'
        : 'Enter a coupon code.',
    );
  }

  protected placeOrder(): void {
    if (this.cart.items().length === 0) {
      this.orderMessage.set('Your bag is empty.');
      return;
    }
    if (!this.address.fullName || !this.address.phone || !this.address.line1 || !this.address.city || !this.address.state || !this.address.postalCode) {
      this.orderMessage.set('Please complete all required shipping details.');
      return;
    }
    this.demoPaymentConfirmed.set(false);
    this.qrPopupOpen.set(true);
  }

  protected cancelQrPayment(): void {
    this.qrPopupOpen.set(false);
  }

  protected confirmQrPayment(): void {
    const member = this.auth.currentUser();
    if (!member) return;
    const fullStoreCategory = this.catalog.categories().find((category) => category.slug === 'full-store');
    const fullStorePurchase = !!fullStoreCategory && this.cart.items().some((line) =>
      line.product.categoryId === fullStoreCategory.id,
    );
    this.auth.addCompletedPurchase({
      memberId: member.memberId,
      amount: this.cart.total(),
      items: this.cart.items().map((line) => `${line.product.name} × ${line.quantity}`),
      commissionScope: fullStorePurchase ? 'FullStore' : 'NetworkLevels',
    });
    this.demoPaymentConfirmed.set(true);
    this.qrPopupOpen.set(false);
    this.cart.clear();
    this.orderMessage.set('Demo payment confirmed. Purchase added to your shopping list.');
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(value);
  }
}
