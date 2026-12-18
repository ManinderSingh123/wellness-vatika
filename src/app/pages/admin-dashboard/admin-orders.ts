import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminOrder, OrderStatus, PaymentStatus } from './admin-data.models';
import { AdminMockDataService } from './admin-mock-data.service';
import { MemberMockDataService } from '../../services/member-mock-data.service';

@Component({
  imports: [FormsModule],
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.html',
})
export class AdminOrders {
  protected readonly data = inject(AdminMockDataService);
  protected readonly memberData = inject(MemberMockDataService);
  protected readonly searchTerm = signal('');
  protected readonly statusFilter = signal('All Order Status');
  protected readonly paymentFilter = signal('All Payment Status');
  protected readonly selectedOrder = signal<AdminOrder | null>(null);
  protected readonly orderStatus = signal<OrderStatus>('Accepted');
  protected readonly paymentStatus = signal<PaymentStatus>('Paid');

  protected readonly filteredOrders = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    return this.data.orders().filter((order) => {
      const matchesQuery = !query || [
        order.id,
        order.customerName,
        order.email,
        order.mobile,
        order.memberId,
      ].some((value) => value.toLowerCase().includes(query));
      const matchesStatus = this.statusFilter() === 'All Order Status' || order.status === this.statusFilter();
      const matchesPayment = this.paymentFilter() === 'All Payment Status' || order.paymentStatus === this.paymentFilter();
      return matchesQuery && matchesStatus && matchesPayment;
    });
  });

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(value);
  }

  protected commissionBreakdown(order: AdminOrder): string {
    const buyer = this.memberData.members().find((member) => member.memberId === order.memberId);
    if (!buyer) return 'No sponsor data';
    const fullStorePurchase = order.items.toUpperCase().includes('FULL STORE');
    const rates: Record<number, number> = fullStorePurchase
      ? { 1: 10 }
      : { 1: 10, 2: 5, 3: 3, 4: 2, 5: 1 };
    const membersById = new Map(this.memberData.members().map((member) => [member.memberId, member]));
    const visited = new Set([buyer.memberId]);
    const awards: string[] = [];
    let sponsorId = buyer.sponsorId;
    const maximumLevel = fullStorePurchase ? 1 : 5;
    for (let level = 1; sponsorId && level <= maximumLevel; level += 1) {
      if (visited.has(sponsorId)) break;
      const sponsor = membersById.get(sponsorId);
      if (!sponsor) break;
      visited.add(sponsorId);
      const amount = Math.round(order.amount * rates[level]) / 100;
      awards.push(`${sponsor.name} L${level}: ${this.formatCurrency(amount)}`);
      sponsorId = sponsor.sponsorId;
    }
    return awards.length > 0 ? awards.join(' · ') : 'No uplines';
  }

  protected formatDate(value: string): string {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    }).format(new Date(value));
  }

  protected manageOrder(order: AdminOrder): void {
    this.selectedOrder.set(order);
    this.orderStatus.set(order.status);
    this.paymentStatus.set(order.paymentStatus);
  }

  protected saveOrderChanges(): void {
    const order = this.selectedOrder();
    if (!order) return;
    this.data.updateOrder(order.id, {
      status: this.orderStatus(),
      paymentStatus: this.paymentStatus(),
    });
    this.selectedOrder.set(null);
  }
}
