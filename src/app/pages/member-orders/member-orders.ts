import { Component, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';
import { MemberMockDataService } from '../../services/member-mock-data.service';

@Component({
  imports: [MemberSidebar, RouterLink, DatePipe],
  selector: 'app-member-orders',
  templateUrl: './member-orders.html',
  styleUrl: './member-orders.scss',
})
export class MemberOrders {
  private readonly router = inject(Router);
  protected readonly auth = inject(MemberMockDataService);
  protected readonly menuOpen = signal(false);

  constructor() {
    effect(() => {
      if (!this.auth.loading() && !this.auth.currentUser()) void this.router.navigate(['/login']);
    });
  }

  protected setMenuOpen(isOpen: boolean): void {
    this.menuOpen.set(isOpen);
  }

  protected purchases() {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId ? this.auth.memberPurchases(memberId) : [];
  }

  protected items(purchaseId: string): string[] {
    return this.auth.purchaseItems(purchaseId);
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);
  }
}
