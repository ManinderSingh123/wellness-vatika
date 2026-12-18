import { Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';
import { MemberMockDataService } from '../../services/member-mock-data.service';
import { FinanceMockService } from '../../services/finance-mock.service';

@Component({
  imports: [MemberSidebar, RouterLink],
  selector: 'app-member-dashboard',
  templateUrl: './member-dashboard.html',
})
export class MemberDashboard {
  private readonly router = inject(Router);
  protected readonly auth = inject(MemberMockDataService);
  protected readonly finance = inject(FinanceMockService);
  protected readonly menuOpen = signal(false);
  protected readonly profileOpen = signal(false);
  protected readonly copyMessage = signal('');

  constructor() {
    effect(() => {
      if (!this.auth.loading() && !this.auth.currentUser()) {
        void this.router.navigate(['/login']);
      }
    });
  }

  protected get referralLink(): string {
    const memberId = this.auth.currentUser()?.memberId ?? '';
    return `https://wellnessvatika.com/register?ref=${encodeURIComponent(memberId)}`;
  }

  protected downlineCount(): number {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId ? this.auth.downlineCount(memberId) : 0;
  }

  protected shoppingTotal(): number {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId
      ? this.auth.memberPurchases(memberId).reduce((total, purchase) => total + purchase.amount, 0)
      : 0;
  }

  protected commissionTotal(): number {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId
      ? this.auth.memberCommissions(memberId).reduce((total, commission) => total + commission.amount, 0)
      : 0;
  }

  protected referralTotal(): number {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId ? this.auth.descendantCount(memberId) : 0;
  }

  protected levelCounts(): Record<number, number> {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId ? this.auth.levelCounts(memberId) : {};
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value);
  }

  protected setMenuOpen(isOpen: boolean): void {
    this.menuOpen.set(isOpen);
  }

  protected toggleProfile(): void {
    this.profileOpen.update((open) => !open);
  }

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }

  protected async copyReferralLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.referralLink);
      this.copyMessage.set('Referral link copied.');
    } catch {
      this.copyMessage.set('Clipboard access is unavailable. Select the link to copy it manually.');
    }
  }

  protected withdrawalUpdates() {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId
      ? this.finance.withdrawals()
        .filter((request) => request.memberId === memberId)
        .slice(0, 3)
      : [];
  }
}
