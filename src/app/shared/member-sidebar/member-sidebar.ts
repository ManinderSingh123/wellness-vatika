import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { inject } from '@angular/core';
import { MemberMockDataService } from '../../services/member-mock-data.service';

interface MemberSubmenuLink {
  label: string;
  href?: string;
  route?: string;
}

interface MemberMenuItem {
  label: string;
  icon: string;
  route?: string;
  href?: string;
  children?: readonly MemberSubmenuLink[];
}

@Component({
  imports: [RouterLink],
  selector: 'app-member-sidebar',
  templateUrl: './member-sidebar.html',
})
export class MemberSidebar {
  @Input() activeLabel = 'Dashboard';
  @Input() menuOpen = false;
  @Output() readonly menuOpenChange = new EventEmitter<boolean>();
  protected readonly auth = inject(MemberMockDataService);

  protected readonly expandedMenu = signal<string | null>(null);

  protected readonly navigationItems: readonly MemberMenuItem[] = [
    { label: 'Admin Dashboard', icon: '▦', route: '/admin/dashboard' },
    { label: 'Dashboard', icon: '▦', route: '/member/dashboard' },
    { label: 'Register New User', icon: '♙', route: '/member/register-user' },
    { label: 'Withdraw Funds', icon: '⇧', route: '/member/withdraw' },
    { label: 'Bank & KYC', icon: '◇', route: '/member/bank-details' },
    {
      label: 'Online Shop',
      icon: '▣',
      children: [
        { label: 'Shop Products', route: '/member/shop' },
        { label: 'Cart & Checkout', route: '/member/cart' },
        { label: 'My Orders', route: '/member/orders' },
      ],
    },
    {
      label: 'My Team',
      icon: '⌘',
      children: [
        { label: 'Tree View', route: '/member/tree' },
        { label: 'My Downline', href: '/member/dashboard#team' },
      ],
    },
    { label: 'My Profile', icon: '⚙', href: '/member/dashboard#profile' },
    { label: 'Logout', icon: '⇥', route: '/login' },
  ];

  protected closeMenu(): void {
    this.menuOpenChange.emit(false);
  }

  protected activateRoute(item: MemberMenuItem): void {
    if (item.label === 'Logout') this.auth.logout();
    this.closeMenu();
  }

  protected toggleExpandedMenu(label: string): void {
    this.expandedMenu.update((current) => current === label ? null : label);
  }

  protected isAdminDashboardVisible(): boolean {
    return this.auth.currentUser()?.memberId === 'WV1000';
  }

  protected isNavigationItemVisible(item: MemberMenuItem): boolean {
    return item.label !== 'Admin Dashboard' || this.isAdminDashboardVisible();
  }
}
