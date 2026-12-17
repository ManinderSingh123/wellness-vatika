import { Injectable, signal } from '@angular/core';
import {
  AdminMember,
  AdminOrder,
  CommissionAward,
  CommissionRates,
} from './admin-data.models';

export const DEFAULT_COMMISSION_RATES: CommissionRates = Object.freeze({
  1: 10,
  2: 5,
  3: 3,
  4: 2,
  5: 1,
});

export const MINIMUM_ELIGIBLE_PURCHASE_AMOUNT = 1000;

@Injectable({ providedIn: 'root' })
export class CommissionService {
  private readonly configuredRates = signal<CommissionRates>(DEFAULT_COMMISSION_RATES);
  readonly rates = this.configuredRates.asReadonly();

  static isValidRates(rates: CommissionRates): boolean {
    if (!rates || typeof rates !== 'object' || Array.isArray(rates)) return false;
    const entries = Object.entries(rates);
    return entries.length > 0 && entries.every(([level, rate]) =>
      Number.isInteger(Number(level)) &&
      Number(level) > 0 &&
      Number.isFinite(rate) &&
      rate >= 0 &&
      rate <= 100,
    );
  }

  configureRates(rates: CommissionRates): void {
    if (!CommissionService.isValidRates(rates)) {
      throw new RangeError('Commission rates must use positive level numbers and percentages from 0 to 100.');
    }
    this.configuredRates.set({ ...rates });
  }

  calculateForOrder(order: AdminOrder, members: readonly AdminMember[]): CommissionAward[] {
    if (
      order.status !== 'Completed' ||
      order.paymentStatus !== 'Paid' ||
      !Number.isFinite(order.amount) ||
      order.amount < MINIMUM_ELIGIBLE_PURCHASE_AMOUNT
    ) return [];

    const membersById = new Map(members.map((member) => [member.memberId, member]));
    const buyer = membersById.get(order.memberId);
    if (!buyer) return [];

    const rates = this.configuredRates();
    const configuredLevels = Object.keys(rates).map(Number).filter((level) => level <= 5);
    const lastConfiguredLevel = Math.min(5, configuredLevels.length > 0 ? Math.max(...configuredLevels) : 0);
    const visited = new Set([buyer.memberId]);
    const awards: CommissionAward[] = [];
    let sponsorId = buyer.sponsorId;

    for (let level = 1; sponsorId && level <= lastConfiguredLevel; level += 1) {
      if (visited.has(sponsorId)) break;
      const sponsor = membersById.get(sponsorId);
      if (!sponsor) break;
      visited.add(sponsorId);

      const ratePercent = rates[level] ?? 0;
      const amount = this.roundMoney(order.amount * ratePercent / 100);
      if (ratePercent > 0 && amount > 0) {
        awards.push({
          orderId: order.id,
          memberId: sponsor.memberId,
          memberName: sponsor.name,
          level,
          ratePercent,
          orderAmount: order.amount,
          amount,
        });
      }
      sponsorId = sponsor.sponsorId;
    }

    return awards;
  }

  private roundMoney(amount: number): number {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
  }
}
