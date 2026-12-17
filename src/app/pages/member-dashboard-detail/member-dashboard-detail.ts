import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';
import { MemberMockDataService, MockMemberAccount } from '../../services/member-mock-data.service';

@Component({
  imports: [MemberSidebar, RouterLink, DatePipe],
  selector: 'app-member-dashboard-detail',
  templateUrl: './member-dashboard-detail.html',
  styleUrl: './member-dashboard-detail.scss',
})
export class MemberDashboardDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly auth = inject(MemberMockDataService);
  protected readonly menuOpen = signal(false);
  private readonly section = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('section') ?? 'referrals')),
    { initialValue: 'referrals' },
  );

  protected readonly title = computed(() => ({
    shopping: 'Shopping details',
    commission: 'Commission details',
    referrals: 'Referral members',
  }[this.section()] ?? 'Dashboard details'));

  constructor() {
    if (!this.auth.loading() && !this.auth.currentUser()) void this.router.navigate(['/login']);
  }

  protected setMenuOpen(isOpen: boolean): void {
    this.menuOpen.set(isOpen);
  }

  protected sectionName(): string {
    return this.section();
  }

  protected purchases() {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId ? this.auth.memberPurchases(memberId) : [];
  }

  protected commissions() {
    const memberId = this.auth.currentUser()?.memberId;
    return memberId ? this.auth.memberCommissions(memberId) : [];
  }

  protected levelMembers(level: number): MockMemberAccount[] {
    const memberId = this.auth.currentUser()?.memberId;
    if (!memberId) return [];
    const found: string[] = [];
    let frontier = [memberId];
    const visited = new Set(frontier);
    for (let currentLevel = 1; currentLevel <= level; currentLevel += 1) {
      const next = this.auth.members()
        .filter((member) => member.sponsorId && frontier.includes(member.sponsorId) && !visited.has(member.memberId))
        .map((member) => member.memberId);
      next.forEach((id) => visited.add(id));
      frontier = next;
      if (currentLevel === level) found.push(...frontier);
    }
    return found
      .map((id) => this.auth.members().find((member) => member.memberId === id))
      .filter((member): member is MockMemberAccount => !!member);
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
  }

  protected purchaseItems(purchaseId: string): string[] {
    return this.auth.purchaseItems(purchaseId);
  }
}
