import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MemberMockDataService } from '../../services/member-mock-data.service';
import { FinanceMockService } from '../../services/finance-mock.service';

@Component({
  imports: [FormsModule],
  selector: 'app-admin-withdrawals',
  templateUrl: './admin-withdrawals.html',
  styleUrl: './admin-withdrawals.scss',
})
export class AdminWithdrawals {
  protected readonly members = inject(MemberMockDataService);
  protected readonly finance = inject(FinanceMockService);
  protected readonly selectedId = signal<string | null>(null);
  protected readonly reference = signal('');
  protected readonly reason = signal('');

  protected memberName(memberId: string): string {
    return this.members.members().find((member) => member.memberId === memberId)?.name ?? memberId;
  }

  protected bank(memberId: string) {
    return this.finance.bankFor(memberId);
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);
  }

  protected approve(id: string): void {
    this.finance.approveWithdrawal(id, this.reference());
  }

  protected decline(id: string): void {
    this.finance.declineWithdrawal(id, this.reason());
  }
}
