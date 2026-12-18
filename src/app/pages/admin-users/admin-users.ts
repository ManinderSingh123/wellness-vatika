import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MemberMockDataService } from '../../services/member-mock-data.service';
import { FinanceMockService } from '../../services/finance-mock.service';

@Component({
  imports: [],
  selector: 'app-admin-users',
  templateUrl: './admin-users.html',
  styleUrl: './admin-users.scss',
})
export class AdminUsers {
  protected readonly members = inject(MemberMockDataService);
  protected readonly finance = inject(FinanceMockService);
  protected readonly selectedMemberId = signal<string | null>(null);
  protected readonly router = inject(Router);

  protected selectedMember() {
    return this.members.members().find((member) => member.memberId === this.selectedMemberId()) ?? null;
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);
  }
}
