import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AdminMockData } from './admin-data.models';
import { AdminMockDataService } from './admin-mock-data.service';

describe('AdminMockDataService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('derives dashboard totals from eligible orders, unique members and processed payouts', () => {
    const service = TestBed.inject(AdminMockDataService);
    const mockData: AdminMockData = {
      snapshotAt: '2026-12-16T23:59:59.999+05:30',
      periodDays: 30,
      commissionRates: { 1: 10, 2: 5, 3: 3, 4: 2, 5: 1 },
      members: [
        { memberId: 'WV1', sponsorId: 'WV2', name: 'Asha Kaur', email: 'asha@example.in', joinedAt: '2026-12-12T10:00:00+05:30', status: 'Active' },
        { memberId: 'WV1', sponsorId: 'WV2', name: 'Asha Kaur', email: 'asha@example.in', joinedAt: '2026-12-10T10:00:00+05:30', status: 'Active' },
        { memberId: 'WV5', sponsorId: null, name: 'Meena Devi', email: 'meena@example.in', joinedAt: '2026-12-11T10:00:00+05:30', status: 'Inactive' },
        { memberId: 'WV2', sponsorId: 'WV3', name: 'Neha Singh', email: 'neha@example.in', joinedAt: '2026-11-17T00:00:00+05:30', status: 'Inactive' },
        { memberId: 'WV3', sponsorId: 'WV4', name: 'Ravi Singh', email: 'ravi@example.in', joinedAt: '2026-11-16T23:59:59+05:30', status: 'Active' },
        { memberId: 'WV4', sponsorId: null, name: 'Jas Kaur', email: 'jas@example.in', joinedAt: '2026-09-30T10:00:00+05:30', status: 'Active' },
      ],
      payouts: [
        { id: 'PAY-1', memberId: 'WV1', memberName: 'Asha Kaur', type: 'Commission', amount: 500, status: 'Processed', createdAt: '2026-11-10T10:00:00+05:30', processedAt: '2026-11-17T00:00:00+05:30' },
        { id: 'PAY-2', memberId: 'WV3', memberName: 'Ravi Singh', type: 'Commission', amount: 200, status: 'Processed', createdAt: '2026-11-16T10:00:00+05:30', processedAt: '2026-11-16T15:00:00+05:30' },
        { id: 'PAY-3', memberId: 'WV1', memberName: 'Asha Kaur', type: 'Withdrawal', amount: 2500, status: 'Pending', createdAt: '2026-12-16T12:00:00+05:30', processedAt: null },
        { id: 'PAY-4', memberId: 'WV2', memberName: 'Neha Singh', type: 'Withdrawal', amount: 1250, status: 'Rejected', createdAt: '2026-12-10T12:00:00+05:30', processedAt: null },
      ],
      categories: [],
      products: [{ id: 1, name: 'Mock product', categoryId: 1, price: 250, stock: 2, type: 'Simple', status: 'Active' }],
      orders: [
        {
          id: 'ORD-1',
          createdAt: '2026-11-17T00:00:00+05:30',
          customerName: 'Asha Kaur',
          memberId: 'WV1',
          email: 'asha@example.in',
          mobile: '+91 90000 10001',
          amount: 120.25,
          paymentStatus: 'Paid',
          status: 'Pending',
          items: 'Mock product',
        },
        {
          id: 'ORD-2',
          createdAt: '2026-12-12T12:00:00+05:30',
          customerName: 'Neha Singh',
          memberId: 'WV2',
          email: 'neha@example.in',
          mobile: '+91 90000 10002',
          amount: 100.1,
          paymentStatus: 'Paid',
          status: 'Accepted',
          items: 'Mock product',
        },
        {
          id: 'ORD-3',
          createdAt: '2026-12-13T12:00:00+05:30',
          customerName: 'Ravi Singh',
          memberId: 'WV3',
          email: 'ravi@example.in',
          mobile: '+91 90000 10003',
          amount: 700,
          paymentStatus: 'Paid',
          status: 'Cancelled',
          items: 'Mock product',
        },
        {
          id: 'ORD-4',
          createdAt: '2026-12-14T12:00:00+05:30',
          customerName: 'Jas Kaur',
          memberId: 'WV4',
          email: 'jas@example.in',
          mobile: '+91 90000 10004',
          amount: 900,
          paymentStatus: 'Pending',
          status: 'Accepted',
          items: 'Mock product',
        },
        {
          id: 'ORD-5',
          createdAt: '2026-11-16T23:59:59+05:30',
          customerName: 'Ravi Singh',
          memberId: 'WV3',
          email: 'ravi@example.in',
          mobile: '+91 90000 10003',
          amount: 50,
          paymentStatus: 'Paid',
          status: 'Accepted',
          items: 'Mock product',
        },
        {
          id: 'ORD-6',
          createdAt: '2026-09-30T12:00:00+05:30',
          customerName: 'Jas Kaur',
          memberId: 'WV4',
          email: 'jas@example.in',
          mobile: '+91 90000 10004',
          amount: 1000,
          paymentStatus: 'Paid',
          status: 'Accepted',
          items: 'Mock product',
        },
      ],
    };

    http.expectOne('/mock-data/admin-data.json').flush(mockData);

    const dashboard = service.dashboard();
    expect(service.loading()).toBe(false);
    expect(dashboard?.periodSales).toBe(220.35);
    expect(dashboard?.previousPeriodSales).toBe(50);
    expect(dashboard?.salesGrowthPercent).toBe(340.7);
    expect(dashboard?.totalSales).toBe(1270.35);
    expect(dashboard?.averageOrderValue).toBe(110.18);
    expect(dashboard?.periodJoinings).toBe(3);
    expect(dashboard?.previousPeriodJoinings).toBe(1);
    expect(dashboard?.totalMembers).toBe(5);
    expect(dashboard?.newMembersThisWeek).toBe(2);
    expect(dashboard?.activeMembers).toBe(3);
    expect(dashboard?.periodPayouts).toBe(500);
    expect(dashboard?.previousPeriodPayouts).toBe(200);
    expect(dashboard?.payoutTransfers).toBe(1);
    expect(dashboard?.pendingWithdrawals).toBe(2500);
    expect(dashboard?.pendingWithdrawalCount).toBe(1);
    expect(dashboard?.bestSalesDayTotal).toBe(120.25);

    service.adjustStock(1, -5);
    expect(service.products()[0]?.stock).toBe(0);
    service.adjustStock(1, 3);
    expect(service.products()[0]?.stock).toBe(3);

    service.updateOrder('ORD-1', { status: 'Completed', paymentStatus: 'Paid' });
    const generatedAwards = service.payouts().filter((payout) => payout.orderId === 'ORD-1');
    expect(generatedAwards.map((payout) => [payout.memberId, payout.level, payout.ratePercent, payout.status])).toEqual([
      ['WV2', 1, 10, 'Pending'],
      ['WV3', 2, 5, 'Pending'],
      ['WV4', 3, 3, 'Pending'],
    ]);
    expect(service.dashboard()?.periodPayouts).toBe(500);
    expect(service.dashboard()?.pendingCommissionCount).toBe(3);
    expect(service.dashboard()?.pendingCommissions).toBe(21.65);
    service.updateOrder('ORD-1', { status: 'Completed', paymentStatus: 'Paid' });
    expect(service.payouts().filter((payout) => payout.orderId === 'ORD-1')).toHaveLength(3);

    service.updateOrder('ORD-1', { status: 'Cancelled', paymentStatus: 'Paid' });
    expect(service.dashboard()?.periodSales).toBe(100.1);
    expect(service.payouts().filter((payout) => payout.orderId === 'ORD-1').every((payout) => payout.status === 'Rejected')).toBe(true);
    expect(service.dashboard()?.pendingCommissionCount).toBe(0);
  });
});
