import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';
import { MemberMockDataService } from '../../services/member-mock-data.service';
import { FinanceMockService } from '../../services/finance-mock.service';

@Component({
  imports: [MemberSidebar, FormsModule],
  selector: 'app-member-bank',
  templateUrl: './member-bank.html',
  styleUrl: './member-bank.scss',
})
export class MemberBank {
  private readonly router = inject(Router);
  protected readonly auth = inject(MemberMockDataService);
  protected readonly finance = inject(FinanceMockService);
  protected readonly menuOpen = signal(false);
  protected readonly message = signal('');
  protected readonly form = {
    accountHolder: '',
    bankName: '',
    accountNumber: '',
    ifsc: '',
    aadhaar: '',
    mobile: '',
    pan: '',
  };

  constructor() {
    const member = this.auth.currentUser();
    if (!member) {
      void this.router.navigate(['/login']);
      return;
    }
    const saved = this.finance.bankFor(member.memberId);
    if (saved) Object.assign(this.form, saved);
  }

  protected save(): void {
    const member = this.auth.currentUser();
    if (!member) return;
    if (!this.form.accountHolder || !this.form.bankName || !this.form.accountNumber || !this.form.ifsc || !this.form.mobile) {
      this.message.set('Account holder, bank, account number, IFSC and mobile are required.');
      return;
    }
    this.finance.saveBankDetails({ memberId: member.memberId, ...this.form });
    this.message.set('Bank/KYC details saved for demo verification.');
  }

  protected setMenuOpen(open: boolean): void {
    this.menuOpen.set(open);
  }
}
