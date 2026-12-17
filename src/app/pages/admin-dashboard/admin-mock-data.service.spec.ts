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

  it('loads mock JSON and applies safe stock and order updates in memory', () => {
    const service = TestBed.inject(AdminMockDataService);
    const mockData: AdminMockData = {
      dashboard: {
        periodSales: 0,
        periodJoinings: 0,
        periodPayouts: 0,
        salesGrowthPercent: 0,
        totalSales: 0,
        totalMembers: 0,
        newMembersThisWeek: 0,
        activeMembers: 0,
        payoutsProcessed: 0,
        payoutTransfers: 0,
        pendingWithdrawals: 0,
        averageOrderValue: 0,
        bestSalesDay: '',
        bestSalesDayTotal: 0,
        salesTrend: [],
        joiningsTrend: [],
        payoutsTrend: [],
      },
      categories: [],
      products: [{ id: 1, name: 'Mock product', categoryId: 1, price: 250, stock: 2, type: 'Simple', status: 'Active' }],
      orders: [{
        id: 'ORD-1',
        createdAt: '2026-12-16T12:00:00+05:30',
        customerName: 'Rajinder Kaur',
        memberId: 'WV1001',
        email: 'rajinder@example.in',
        mobile: '+91 90000 10001',
        amount: 250,
        paymentStatus: 'Pending',
        status: 'Pending',
        items: 'Mock product',
      }],
    };

    http.expectOne('/mock-data/admin-data.json').flush(mockData);

    expect(service.loading()).toBe(false);
    service.adjustStock(1, -5);
    expect(service.products()[0]?.stock).toBe(0);
    service.adjustStock(1, 3);
    expect(service.products()[0]?.stock).toBe(3);
    service.updateOrder('ORD-1', { status: 'Accepted', paymentStatus: 'Paid' });
    expect(service.orders()[0]?.status).toBe('Accepted');
    expect(service.orders()[0]?.paymentStatus).toBe('Paid');
  });
});
