import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import {
  AdminCategory,
  AdminDashboardData,
  AdminMember,
  AdminMockData,
  AdminOrder,
  AdminPayout,
  AdminProduct,
  SalesPoint,
} from './admin-data.models';
import { CommissionService } from './commission.service';
import { MemberMockDataService } from '../../services/member-mock-data.service';

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const REPORT_TIME_ZONE = 'Asia/Kolkata';
const CATALOG_STORAGE_KEY = 'wellness-vatika-admin-catalog';
const CATALOG_SEED_VERSION_KEY = 'wellness-vatika-admin-catalog-version';
const CATALOG_SEED_VERSION = 'seven-per-category-v1';

@Injectable({ providedIn: 'root' })
export class AdminMockDataService {
  private readonly http = inject(HttpClient);
  private readonly commissionService = inject(CommissionService);
  private readonly memberAuth = inject(MemberMockDataService);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly snapshotAt = signal<string | null>(null);
  readonly periodDays = signal(30);
  readonly members = signal<AdminMember[]>([]);
  readonly payouts = signal<AdminPayout[]>([]);
  readonly categories = signal<AdminCategory[]>([]);
  readonly products = signal<AdminProduct[]>([]);
  readonly orders = signal<AdminOrder[]>([]);
  readonly activeCategories = computed(() => this.categories().filter((category) => category.active));
  readonly dashboard = computed(() => this.calculateDashboard());

  constructor() {
    const catalogVersionMatches = localStorage.getItem(CATALOG_SEED_VERSION_KEY) === CATALOG_SEED_VERSION;
    const storedCatalog = catalogVersionMatches ? this.readStoredCatalog() : null;
    window.addEventListener('storage', (event) => {
      if (event.storageArea !== localStorage || event.key !== CATALOG_STORAGE_KEY) return;
      const catalog = this.readStoredCatalog();
      if (!catalog) return;
      this.categories.set(catalog.categories);
      this.products.set(catalog.products);
    });
    if (storedCatalog) {
      this.categories.set(storedCatalog.categories);
      this.products.set(storedCatalog.products);
      this.loading.set(false);
    }

    this.http.get<AdminMockData>('/mock-data/admin-data.json').subscribe({
      next: (data) => {
        if (!Number.isFinite(Date.parse(data.snapshotAt)) || !Number.isInteger(data.periodDays) || data.periodDays < 1) {
          this.loadError.set('Admin sample data has an invalid reporting date or period.');
          this.loading.set(false);
          return;
        }
        if (!CommissionService.isValidRates(data.commissionRates)) {
          this.loadError.set('Admin sample data has an invalid commission-rate configuration.');
          this.loading.set(false);
          return;
        }
        this.commissionService.configureRates(data.commissionRates);
        this.snapshotAt.set(data.snapshotAt);
        this.periodDays.set(data.periodDays);
        this.members.set(data.members);
        this.payouts.set(data.payouts);
        if (!storedCatalog) {
          this.categories.set(data.categories);
          this.products.set(data.products);
        }
        this.orders.set(data.orders);
        for (const order of data.orders) this.syncCommissionPayoutsForOrder(order);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('Unable to load admin mock data.', error);
        this.loadError.set('Admin sample data could not be loaded. Refresh the page to try again.');
        this.loading.set(false);
      },
    });

    effect(() => {
      if (this.memberAuth.loading()) return;
      const mockAccounts = this.memberAuth.members();
      const mockAdminMembers: AdminMember[] = mockAccounts.map((member) => ({
        memberId: member.memberId,
        sponsorId: member.sponsorId,
        name: member.name,
        email: member.email,
        joinedAt: member.joinedAt,
        status: member.status,
      }));
      if (mockAdminMembers.length === 0) return;
      const memberPurchases = this.memberAuth.purchases();
      const memberCommissions = this.memberAuth.commissions();
      untracked(() => {
        this.members.set(mockAdminMembers);

        const memberLookup = new Map(mockAccounts.map((member) => [member.memberId, member]));
        this.orders.set(memberPurchases
          .filter((purchase) => purchase.status === 'Completed')
          .map((purchase) => {
            const member = memberLookup.get(purchase.memberId);
            return {
              id: purchase.id,
              createdAt: purchase.purchasedAt,
              customerName: member?.name ?? purchase.memberId,
              memberId: purchase.memberId,
              email: member?.email ?? '',
              mobile: '',
              amount: purchase.amount,
              paymentStatus: 'Paid' as const,
              status: 'Completed' as const,
              items: purchase.items?.join(', ')
                ?? (this.memberAuth.purchaseItems(purchase.id).join(', ') || 'Member mock purchase'),
            };
          }));

        this.payouts.set(memberCommissions.map((commission) => {
          const member = memberLookup.get(commission.memberId);
          return {
            id: commission.id,
            memberId: commission.memberId,
            memberName: member?.name ?? commission.memberId,
            type: 'Commission' as const,
            amount: commission.amount,
            status: commission.status === 'Processed' ? 'Processed' as const : 'Pending' as const,
            createdAt: commission.earnedAt,
            processedAt: commission.status === 'Processed' ? commission.earnedAt : null,
            orderId: commission.id,
            level: commission.level,
          };
        }));

        const latestPurchaseTime = memberPurchases.reduce(
          (latest, purchase) => Math.max(latest, Date.parse(purchase.purchasedAt)),
          Date.parse(this.snapshotAt() ?? '1970-01-01T00:00:00Z'),
        );
        const latestCommissionTime = memberCommissions.reduce(
          (latest, commission) => Math.max(latest, Date.parse(commission.earnedAt)),
          Date.parse(this.snapshotAt() ?? '1970-01-01T00:00:00Z'),
        );
        const latestTime = Math.max(latestPurchaseTime, latestCommissionTime);
        if (Number.isFinite(latestTime)) {
          const latestDate = new Date(latestTime);
          const endOfLatestDay = new Date(latestDate);
          endOfLatestDay.setHours(23, 59, 59, 999);
          this.snapshotAt.set(endOfLatestDay.toISOString());
        }
      });
    });
  }

  addCategory(category: Omit<AdminCategory, 'id'>): void {
    this.categories.update((categories) => [
      ...categories,
      { ...category, id: this.nextId(categories) },
    ]);
    this.persistCatalog();
  }

  updateCategory(id: number, changes: Omit<AdminCategory, 'id'>): void {
    this.categories.update((categories) =>
      categories.map((category) => category.id === id ? { ...changes, id } : category),
    );
    this.persistCatalog();
  }

  removeCategory(id: number): void {
    this.categories.update((categories) => categories.filter((category) => category.id !== id));
    this.persistCatalog();
  }

  addProduct(product: Omit<AdminProduct, 'id'>): void {
    this.products.update((products) => [
      ...products,
      { ...product, id: this.nextId(products) },
    ]);
    this.persistCatalog();
  }

  updateProduct(id: number, changes: Omit<AdminProduct, 'id'>): void {
    this.products.update((products) =>
      products.map((product) => product.id === id ? { ...changes, id } : product),
    );
    this.persistCatalog();
  }

  removeProduct(id: number): void {
    this.products.update((products) => products.filter((product) => product.id !== id));
    this.persistCatalog();
  }

  adjustStock(id: number, change: number): void {
    this.products.update((products) =>
      products.map((product) =>
        product.id === id ? { ...product, stock: Math.max(0, product.stock + change) } : product,
      ),
    );
    this.persistCatalog();
  }

  updateOrder(id: string, changes: Pick<AdminOrder, 'status' | 'paymentStatus'>): void {
    const existingOrder = this.orders().find((order) => order.id === id);
    if (!existingOrder) return;
    this.orders.update((orders) =>
      orders.map((order) => order.id === id ? { ...order, ...changes } : order),
    );
    const updatedOrder = this.orders().find((order) => order.id === id);
    if (updatedOrder) this.syncCommissionPayoutsForOrder(updatedOrder);
  }

  private syncCommissionPayoutsForOrder(order: AdminOrder): void {
    const existingAwards = this.payouts().filter((payout) =>
      payout.type === 'Commission' && payout.orderId === order.id,
    );
    const qualifies = order.status === 'Completed' && order.paymentStatus === 'Paid';

    if (!qualifies) {
      if (existingAwards.some((payout) => payout.status === 'Pending')) {
        this.payouts.update((payouts) =>
          payouts.map((payout) =>
            payout.type === 'Commission' &&
            payout.orderId === order.id &&
            payout.status === 'Pending'
              ? { ...payout, status: 'Rejected' }
              : payout,
          ),
        );
      }
      return;
    }

    if (existingAwards.length > 0) {
      this.payouts.update((payouts) =>
        payouts.map((payout) =>
          payout.type === 'Commission' &&
          payout.orderId === order.id &&
          payout.status === 'Rejected'
            ? { ...payout, status: 'Pending' }
            : payout,
        ),
      );
      return;
    }

    const awards = this.commissionService.calculateForOrder(order, this.members());
    if (awards.length === 0) return;

    const createdAt = new Date().toISOString();
    this.payouts.update((payouts) => [
      ...payouts,
      ...awards.map((award): AdminPayout => ({
        id: `COM-${order.id}-L${award.level}-${award.memberId}`,
        memberId: award.memberId,
        memberName: award.memberName,
        type: 'Commission',
        amount: award.amount,
        status: 'Pending',
        createdAt,
        processedAt: null,
        orderId: award.orderId,
        level: award.level,
        ratePercent: award.ratePercent,
      })),
    ]);
  }

  private calculateDashboard(): AdminDashboardData | null {
    const snapshotAt = this.snapshotAt();
    if (!snapshotAt) return null;

    const snapshotTime = Date.parse(snapshotAt);
    const periodDays = this.periodDays();
    const currentStart = snapshotTime - periodDays * DAY_IN_MILLISECONDS + 1;
    const previousEnd = currentStart - 1;
    const previousStart = previousEnd - periodDays * DAY_IN_MILLISECONDS + 1;

    const revenueOrders = this.orders().filter((order) =>
      order.paymentStatus === 'Paid' && order.status !== 'Cancelled',
    );
    const currentSalesOrders = revenueOrders.filter((order) =>
      this.isInPeriod(order.createdAt, currentStart, snapshotTime),
    );
    const previousSalesOrders = revenueOrders.filter((order) =>
      this.isInPeriod(order.createdAt, previousStart, previousEnd),
    );
    const periodSales = this.sumAmounts(currentSalesOrders);
    const previousPeriodSales = this.sumAmounts(previousSalesOrders);

    const members = this.uniqueMembersById(this.members());
    const currentJoinings = members.filter((member) =>
      this.isInPeriod(member.joinedAt, currentStart, snapshotTime),
    );
    const previousJoinings = members.filter((member) =>
      this.isInPeriod(member.joinedAt, previousStart, previousEnd),
    );
    const weekStart = snapshotTime - 7 * DAY_IN_MILLISECONDS + 1;
    const activeMemberIds = new Set(
      members.filter((member) => member.status === 'Active').map((member) => member.memberId),
    );

    const processedPayouts = this.payouts().filter((payout) =>
      payout.status === 'Processed' && payout.processedAt !== null,
    );
    const currentPayouts = processedPayouts.filter((payout) =>
      this.isInPeriod(payout.processedAt, currentStart, snapshotTime),
    );
    const previousPayouts = processedPayouts.filter((payout) =>
      this.isInPeriod(payout.processedAt, previousStart, previousEnd),
    );
    const pendingWithdrawalRequests = this.payouts().filter((payout) =>
      payout.type === 'Withdrawal' && payout.status === 'Pending',
    );
    const pendingCommissionAwards = this.payouts().filter((payout) =>
      payout.type === 'Commission' && payout.status === 'Pending',
    );

    const bestSalesDay = this.getBestSalesDay(currentSalesOrders);
    const salesTrend = this.makeTrend(currentStart, snapshotTime, periodDays, currentSalesOrders, (order) => order.createdAt, (order) => order.amount);
    const joiningsTrend = this.makeTrend(currentStart, snapshotTime, periodDays, currentJoinings, (member) => member.joinedAt, () => 1);
    const payoutsTrend = this.makeTrend(currentStart, snapshotTime, periodDays, currentPayouts, (payout) => payout.processedAt ?? '', (payout) => payout.amount);
    const totalMembers = members.length;

    return {
      snapshotLabel: new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: REPORT_TIME_ZONE,
      }).format(new Date(snapshotTime)),
      periodDays,
      periodSales,
      previousPeriodSales,
      salesGrowthPercent: this.growthPercent(periodSales, previousPeriodSales),
      totalSales: this.sumAmounts(revenueOrders),
      periodJoinings: new Set(currentJoinings.map((member) => member.memberId)).size,
      previousPeriodJoinings: new Set(previousJoinings.map((member) => member.memberId)).size,
      joiningsGrowthPercent: this.growthPercent(
        new Set(currentJoinings.map((member) => member.memberId)).size,
        new Set(previousJoinings.map((member) => member.memberId)).size,
      ),
      totalMembers,
      newMembersThisWeek: new Set(
        members
          .filter((member) => this.isInPeriod(member.joinedAt, weekStart, snapshotTime))
          .map((member) => member.memberId),
      ).size,
      activeMembers: activeMemberIds.size,
      periodPayouts: this.sumAmounts(currentPayouts),
      previousPeriodPayouts: this.sumAmounts(previousPayouts),
      payoutGrowthPercent: this.growthPercent(this.sumAmounts(currentPayouts), this.sumAmounts(previousPayouts)),
      payoutTransfers: currentPayouts.length,
      pendingCommissions: this.sumAmounts(pendingCommissionAwards),
      pendingCommissionCount: pendingCommissionAwards.length,
      pendingWithdrawals: this.sumAmounts(pendingWithdrawalRequests),
      pendingWithdrawalCount: pendingWithdrawalRequests.length,
      averageOrderValue: currentSalesOrders.length === 0
        ? 0
        : this.roundMoney(periodSales / currentSalesOrders.length),
      bestSalesDay: bestSalesDay.label,
      bestSalesDayTotal: bestSalesDay.amount,
      salesTrend,
      joiningsTrend,
      payoutsTrend,
    };
  }

  private makeTrend<T>(
    periodStart: number,
    periodEnd: number,
    periodDays: number,
    records: readonly T[],
    getDate: (record: T) => string,
    getAmount: (record: T) => number,
  ): SalesPoint[] {
    const points: SalesPoint[] = [];
    for (let offsetDays = 0; offsetDays < periodDays; offsetDays += 7) {
      const start = periodStart + offsetDays * DAY_IN_MILLISECONDS;
      const end = Math.min(start + 7 * DAY_IN_MILLISECONDS - 1, periodEnd);
      const bucketRecords = records.filter((record) => this.isInPeriod(getDate(record), start, end));
      points.push({
        label: this.formatDayLabel(start),
        amount: this.sumAmounts(bucketRecords.map((record) => ({ amount: getAmount(record) }))),
      });
    }
    return points;
  }

  private getBestSalesDay(orders: readonly AdminOrder[]): { label: string; amount: number } {
    const totalsByDay = new Map<string, { timestamp: number; cents: number }>();
    for (const order of orders) {
      const timestamp = Date.parse(order.createdAt);
      const dayKey = this.dateKey(timestamp);
      const total = totalsByDay.get(dayKey) ?? { timestamp, cents: 0 };
      total.cents += Math.round(order.amount * 100);
      totalsByDay.set(dayKey, total);
    }

    let bestDay: { timestamp: number; cents: number } | null = null;
    for (const total of totalsByDay.values()) {
      if (!bestDay || total.cents > bestDay.cents) bestDay = total;
    }
    return bestDay
      ? { label: this.formatDayLabel(bestDay.timestamp), amount: bestDay.cents / 100 }
      : { label: 'No sales', amount: 0 };
  }

  private dateKey(timestamp: number): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: REPORT_TIME_ZONE,
    }).formatToParts(new Date(timestamp));
    const year = parts.find((part) => part.type === 'year')?.value ?? '';
    const month = parts.find((part) => part.type === 'month')?.value ?? '';
    const day = parts.find((part) => part.type === 'day')?.value ?? '';
    return `${year}-${month}-${day}`;
  }

  private formatDayLabel(timestamp: number): string {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: REPORT_TIME_ZONE,
    }).format(new Date(timestamp));
  }

  private isInPeriod(value: string | null, start: number, end: number): boolean {
    if (!value) return false;
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) && timestamp >= start && timestamp <= end;
  }

  private sumAmounts(records: readonly { amount: number }[]): number {
    const totalCents = records.reduce((sum, record) => sum + Math.round(record.amount * 100), 0);
    return totalCents / 100;
  }

  private uniqueMembersById(records: readonly AdminMember[]): AdminMember[] {
    const uniqueMembers = new Map<string, AdminMember>();
    for (const member of records) {
      const current = uniqueMembers.get(member.memberId);
      if (!current || Date.parse(member.joinedAt) < Date.parse(current.joinedAt)) {
        uniqueMembers.set(member.memberId, member);
      }
    }
    return [...uniqueMembers.values()];
  }

  private roundMoney(amount: number): number {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
  }

  private growthPercent(current: number, previous: number): number | null {
    if (previous === 0) return current === 0 ? 0 : null;
    return Math.round(((current - previous) / previous) * 1000) / 10;
  }

  private nextId(records: readonly { id: number }[]): number {
    return records.reduce((next, record) => Math.max(next, record.id + 1), 1);
  }

  private persistCatalog(): void {
    try {
      localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify({
        categories: this.categories(),
        products: this.products(),
      }));
      localStorage.setItem(CATALOG_SEED_VERSION_KEY, CATALOG_SEED_VERSION);
    } catch (error) {
      console.warn('Catalog changes could not be persisted in browser storage.', error);
    }
  }

  private readStoredCatalog(): { categories: AdminCategory[]; products: AdminProduct[] } | null {
    try {
      const stored = localStorage.getItem(CATALOG_STORAGE_KEY);
      if (!stored) return null;
      const parsed = JSON.parse(stored) as { categories?: unknown; products?: unknown };
      if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.products)) return null;
      return {
        categories: parsed.categories as AdminCategory[],
        products: parsed.products as AdminProduct[],
      };
    } catch {
      return null;
    }
  }
}
