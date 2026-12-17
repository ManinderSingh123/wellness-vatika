import { Component, signal } from '@angular/core';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';

@Component({
  imports: [MemberSidebar],
  selector: 'app-member-dashboard',
  templateUrl: './member-dashboard.html',
})
export class MemberDashboard {
  protected readonly menuOpen = signal(false);
  protected readonly profileOpen = signal(false);
  protected readonly copyMessage = signal('');

  protected readonly referralLink = 'https://wellnessvatika.com/register?ref=1000';

  protected readonly glanceCards = [
    { label: 'TOTAL TEAM', value: '73', description: 'Total users in your downline', icon: 'people' },
    { label: 'TOTAL ACTIVE IN TEAM', value: '62', description: 'Active members in your downline', icon: 'active' },
    { label: 'TOTAL DIRECT TEAM', value: '1', description: 'Members you referred directly', icon: 'direct' },
    { label: 'TOTAL DIRECT ACTIVE', value: '1', description: 'Active members you referred directly', icon: 'direct-active' },
  ] as const;

  protected readonly walletCards = [
    { label: 'WALLET BALANCE', value: '₹ 37.09', description: 'Total balance in your earning wallet', icon: '₹' },
    { label: 'SHOPPING WALLET', value: '₹ 0.00', description: 'Total balance in your Shopping Wallet', icon: '◉' },
  ] as const;

  protected readonly incomeMonths = [
    { label: 'Jul', height: 3 },
    { label: 'Aug', height: 3 },
    { label: 'Sep', height: 58 },
    { label: 'Oct', height: 100 },
    { label: 'Nov', height: 3 },
    { label: 'Dec', height: 8 },
  ] as const;

  protected readonly transactions = [
    { id: 1, amount: '+₹ 29.02', date: '16 Dec', status: 'Processed' },
    { id: 2, amount: '+₹ 11.43', date: '16 Oct', status: 'Processed' },
    { id: 3, amount: '+₹ 10.00', date: '15 Oct', status: 'Processed' },
    { id: 4, amount: '+₹ 20.00', date: '15 Oct', status: 'Processed' },
  ] as const;

  protected readonly earnings = [
    { id: 1, amount: '+₹ 29.02', date: '16 Dec 2026, 06:34 PM' },
    { id: 2, amount: '+₹ 11.43', date: '16 Oct 2026, 12:34 PM' },
    { id: 3, amount: '+₹ 10.00', date: '15 Oct 2026, 10:51 AM' },
  ] as const;

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected setMenuOpen(isOpen: boolean): void {
    this.menuOpen.set(isOpen);
  }

  protected toggleProfile(): void {
    this.profileOpen.update((open) => !open);
  }

  protected async copyReferralLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.referralLink);
      this.copyMessage.set('Referral link copied.');
    } catch {
      this.copyMessage.set('Clipboard access is unavailable. Select the link to copy it manually.');
    }
  }
}
