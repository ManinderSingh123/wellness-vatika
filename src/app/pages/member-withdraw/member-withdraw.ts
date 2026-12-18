import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';
import { MemberMockDataService } from '../../services/member-mock-data.service';
import { FinanceMockService } from '../../services/finance-mock.service';

@Component({
  imports: [MemberSidebar, FormsModule, DatePipe],
  selector: 'app-member-withdraw',
  templateUrl: './member-withdraw.html',
  styleUrl: './member-withdraw.scss',
})
export class MemberWithdraw {
  protected readonly auth = inject(MemberMockDataService);
  protected readonly finance = inject(FinanceMockService);
  protected readonly menuOpen = signal(false);
  protected readonly amount = signal(0);
  protected readonly message = signal('');

  protected balance(): number {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId ? this.finance.commissionBalance(memberId) : 0;
  }

  protected requests() {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId ? this.finance.withdrawals().filter((item) => item.memberId === memberId) : [];
  }

  protected payouts() {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId ? this.finance.payouts().filter((item) => item.memberId === memberId) : [];
  }

  protected submit(): void {
    const memberId = this.auth.currentUser()?.memberId;
    if (!memberId) return;
    this.message.set(this.finance.createWithdrawal(memberId, Number(this.amount())) ?? 'Withdrawal request submitted.');
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);
  }

  protected setMenuOpen(open: boolean): void {
    this.menuOpen.set(open);
  }
}
