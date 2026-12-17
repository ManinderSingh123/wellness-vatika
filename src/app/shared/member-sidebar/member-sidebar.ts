import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface MemberSubmenuLink {
  label: string;
  href: string;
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

  protected readonly expandedMenu = signal<string | null>(null);

  protected readonly navigationItems: readonly MemberMenuItem[] = [
    { label: 'Admin Dashboard', icon: '▦', route: '/admin/dashboard' },
    { label: 'Dashboard', icon: '▦', route: '/member/dashboard' },
    { label: 'KYC Verification', icon: '◇', href: '/member/dashboard#overview' },
    { label: 'Register New User', icon: '♙', route: '/member/register-user' },
    { label: 'Withdraw Funds', icon: '⇧', href: '/member/dashboard#wallets' },
    { label: 'Support Tickets', icon: '?', href: '/member/dashboard#recent-activity' },
    { label: 'Announcements', icon: '▤', href: '/member/dashboard#recent-activity' },
    {
      label: 'Online Shop',
      icon: '▣',
      children: [
        { label: 'Shop Products', href: '/#ranges' },
        { label: 'Cart & Checkout', href: '/#ranges' },
        { label: 'My Orders', href: '/member/dashboard#plans' },
      ],
    },
    {
      label: 'Reports',
      icon: '▧',
      children: [
        { label: 'Income summary', href: '/member/dashboard#income' },
        { label: 'Recent earnings', href: '/member/dashboard#earnings' },
      ],
    },
    {
      label: 'My Team',
      icon: '⌘',
      children: [
        { label: 'Tree View', href: '/member/dashboard#team' },
        { label: 'My Downline', href: '/member/dashboard#team' },
      ],
    },
    {
      label: 'Settings',
      icon: '⚙',
      children: [
        { label: 'My Profile', href: '/member/dashboard#profile' },
        { label: 'Security & Authentication', href: '/member/dashboard#profile' },
      ],
    },
    { label: 'Logout', icon: '⇥', route: '/login' },
  ];

  protected closeMenu(): void {
    this.menuOpenChange.emit(false);
  }

  protected toggleExpandedMenu(label: string): void {
    this.expandedMenu.update((current) => current === label ? null : label);
  }
}
