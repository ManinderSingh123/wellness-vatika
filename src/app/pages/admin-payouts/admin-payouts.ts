import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MemberMockDataService } from '../../services/member-mock-data.service';
import { FinanceMockService } from '../../services/finance-mock.service';

@Component({
  imports: [DatePipe],
  selector: 'app-admin-payouts',
  templateUrl: './admin-payouts.html',
  styleUrl: './admin-payouts.scss',
})
export class AdminPayouts {
  protected readonly members = inject(MemberMockDataService);
  protected readonly finance = inject(FinanceMockService);

  protected memberName(memberId: string): string {
    return this.members.members().find((member) => member.memberId === memberId)?.name ?? memberId;
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);
  }
}
