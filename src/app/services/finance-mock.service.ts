import { Injectable, inject, signal } from '@angular/core';
import { MemberMockDataService } from './member-mock-data.service';

export interface BankDetails {
  memberId: string;
  accountHolder: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  aadhaar: string;
  mobile: string;
  pan: string;
  updatedAt: string;
}

export type WithdrawalStatus = 'Pending' | 'Approved' | 'Declined';

export interface WithdrawalRequest {
  id: string;
  memberId: string;
  amount: number;
  status: WithdrawalStatus;
  requestedAt: string;
  processedAt: string | null;
  adminMessage: string;
}

export interface PayoutRecord {
  id: string;
  memberId: string;
  withdrawalId: string;
  amount: number;
  paidAt: string;
  reference: string;
}

const BANK_KEY = 'wv-bank-details';
const WITHDRAWAL_KEY = 'wv-withdrawals';
const PAYOUT_KEY = 'wv-payouts';

@Injectable({ providedIn: 'root' })
export class FinanceMockService {
  private readonly members = inject(MemberMockDataService);

  readonly bankDetails = signal<BankDetails[]>(this.read(BANK_KEY, []));
  readonly withdrawals = signal<WithdrawalRequest[]>(this.read(WITHDRAWAL_KEY, []));
  readonly payouts = signal<PayoutRecord[]>(this.read(PAYOUT_KEY, []));

  constructor() {
    window.addEventListener('storage', (event) => {
      if (event.key === BANK_KEY) this.bankDetails.set(this.read(BANK_KEY, []));
      if (event.key === WITHDRAWAL_KEY) this.withdrawals.set(this.read(WITHDRAWAL_KEY, []));
      if (event.key === PAYOUT_KEY) this.payouts.set(this.read(PAYOUT_KEY, []));
    });
  }

  saveBankDetails(details: Omit<BankDetails, 'updatedAt'>): void {
    const saved: BankDetails = { ...details, updatedAt: new Date().toISOString() };
    this.bankDetails.update((items) => [
      ...items.filter((item) => item.memberId !== details.memberId),
      saved,
    ]);
    this.write(BANK_KEY, this.bankDetails());
  }

  bankFor(memberId: string): BankDetails | undefined {
    return this.bankDetails().find((item) => item.memberId === memberId);
  }

  commissionBalance(memberId: string): number {
    const earned = this.members.memberCommissions(memberId)
      .reduce((total, commission) => total + commission.amount, 0);
    const paid = this.payouts()
      .filter((payout) => payout.memberId === memberId)
      .reduce((total, payout) => total + payout.amount, 0);
    const reserved = this.withdrawals()
      .filter((request) => request.memberId === memberId && request.status === 'Pending')
      .reduce((total, request) => total + request.amount, 0);
    return Math.max(0, earned - paid - reserved);
  }

  createWithdrawal(memberId: string, amount: number): string | null {
    if (amount <= 0) return 'Enter a valid amount.';
    if (!this.bankFor(memberId)) return 'Save your bank details before requesting a withdrawal.';
    if (amount > this.commissionBalance(memberId)) return 'Amount exceeds your available commission balance.';
    const request: WithdrawalRequest = {
      id: `WDR-${Date.now()}`,
      memberId,
      amount,
      status: 'Pending',
      requestedAt: new Date().toISOString(),
      processedAt: null,
      adminMessage: 'Request submitted for verification.',
    };
    this.withdrawals.update((items) => [request, ...items]);
    this.write(WITHDRAWAL_KEY, this.withdrawals());
    return null;
  }

  approveWithdrawal(id: string, reference: string): void {
    const request = this.withdrawals().find((item) => item.id === id);
    if (!request || request.status !== 'Pending') return;
    const now = new Date().toISOString();
    this.withdrawals.update((items) => items.map((item) =>
      item.id === id
        ? { ...item, status: 'Approved', processedAt: now, adminMessage: 'Approved and payout paid.' }
        : item,
    ));
    this.payouts.update((items) => [{
      id: `PAY-${Date.now()}`,
      memberId: request.memberId,
      withdrawalId: id,
      amount: request.amount,
      paidAt: now,
      reference: reference.trim() || 'Demo payout',
    }, ...items]);
    this.write(WITHDRAWAL_KEY, this.withdrawals());
    this.write(PAYOUT_KEY, this.payouts());
  }

  declineWithdrawal(id: string, reason: string): void {
    const now = new Date().toISOString();
    this.withdrawals.update((items) => items.map((item) =>
      item.id === id && item.status === 'Pending'
        ? { ...item, status: 'Declined', processedAt: now, adminMessage: reason.trim() || 'Declined after verification.' }
        : item,
    ));
    this.write(WITHDRAWAL_KEY, this.withdrawals());
  }

  private read<T>(key: string, fallback: T): T {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) as T : fallback;
    } catch {
      return fallback;
    }
  }

  private write(key: string, value: unknown): void {
    localStorage.setItem(key, JSON.stringify(value));
  }
}
