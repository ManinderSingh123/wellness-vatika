import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';
import { MemberCartService } from '../../services/member-cart.service';

@Component({
  imports: [MemberSidebar, RouterLink],
  selector: 'app-member-cart',
  templateUrl: './member-cart.html',
  styleUrl: './member-cart.scss',
})
export class MemberCart {
  private readonly router = inject(Router);
  protected readonly cart = inject(MemberCartService);
  protected readonly menuOpen = signal(false);

  protected setMenuOpen(isOpen: boolean): void {
    this.menuOpen.set(isOpen);
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(value);
  }
}
