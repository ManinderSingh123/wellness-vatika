import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

interface AdminPageLink {
  label: string;
  path: string;
  section: string;
}

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-admin-shell',
  templateUrl: './admin-shell.html',
})
export class AdminShell {
  private readonly router = inject(Router);

  protected readonly menuOpen = signal(false);
  protected readonly ecommerceExpanded = signal(true);
  protected readonly quickSearch = signal('');
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly pageContext = computed(() => {
    const url = this.currentUrl().split('?')[0];
    if (url.endsWith('/ecommerce/orders')) return { section: 'E-Commerce', title: 'Orders' };
    if (url.endsWith('/ecommerce/products')) return { section: 'E-Commerce', title: 'Products' };
    if (url.endsWith('/ecommerce/stock')) return { section: 'E-Commerce', title: 'Stock Manager' };
    if (url.endsWith('/ecommerce/categories')) return { section: 'E-Commerce', title: 'Categories' };
    if (url.endsWith('/users')) return { section: 'Administration', title: 'Users' };
    if (url.endsWith('/withdrawals')) return { section: 'Administration', title: 'Withdrawal Requests' };
    if (url.endsWith('/payouts')) return { section: 'Administration', title: 'Payouts' };
    return { section: 'Workspace', title: 'Dashboard' };
  });

  private readonly pageLinks: readonly AdminPageLink[] = [
    { label: 'Dashboard', path: '/admin/dashboard', section: 'Workspace' },
    { label: 'Orders', path: '/admin/ecommerce/orders', section: 'E-Commerce' },
    { label: 'Products', path: '/admin/ecommerce/products', section: 'E-Commerce' },
    { label: 'Stock Manager', path: '/admin/ecommerce/stock', section: 'E-Commerce' },
    { label: 'Categories', path: '/admin/ecommerce/categories', section: 'E-Commerce' },
    { label: 'Users', path: '/admin/users', section: 'Administration' },
    { label: 'Withdrawal Requests', path: '/admin/withdrawals', section: 'Administration' },
    { label: 'Payouts', path: '/admin/payouts', section: 'Administration' },
  ];

  protected readonly searchResults = computed(() => {
    const query = this.quickSearch().trim().toLowerCase();
    return query
      ? this.pageLinks.filter((page) => page.label.toLowerCase().includes(query) || page.section.toLowerCase().includes(query))
      : [];
  });

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected toggleEcommerce(): void {
    this.ecommerceExpanded.update((expanded) => !expanded);
  }

  protected updateQuickSearch(event: Event): void {
    if (event.currentTarget instanceof HTMLInputElement) {
      this.quickSearch.set(event.currentTarget.value);
    }
  }

  protected clearQuickSearch(): void {
    this.quickSearch.set('');
  }
}
