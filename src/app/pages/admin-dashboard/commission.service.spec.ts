import { AdminMember, AdminOrder } from './admin-data.models';
import { CommissionService } from './commission.service';

describe('CommissionService', () => {
  it('walks actual sponsor links and pays only the configured first five levels', () => {
    const service = new CommissionService();
    const members: AdminMember[] = [
      { memberId: 'buyer-82', sponsorId: 'sponsor-15', name: 'Buyer', email: 'buyer@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'sponsor-15', sponsorId: 'sponsor-93', name: 'Sponsor 1', email: 's1@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'sponsor-93', sponsorId: 'sponsor-27', name: 'Sponsor 2', email: 's2@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'sponsor-27', sponsorId: 'sponsor-61', name: 'Sponsor 3', email: 's3@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'sponsor-61', sponsorId: 'sponsor-44', name: 'Sponsor 4', email: 's4@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'sponsor-44', sponsorId: 'sponsor-38', name: 'Sponsor 5', email: 's5@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'sponsor-38', sponsorId: null, name: 'Sponsor 6', email: 's6@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
    ];
    const order: AdminOrder = {
      id: 'ORD-COMMISSION-1',
      createdAt: '2026-12-17T10:00:00+05:30',
      customerName: 'Buyer',
      memberId: 'buyer-82',
      email: 'buyer@example.in',
      mobile: '+91 90000 10001',
      amount: 1000,
      paymentStatus: 'Paid',
      status: 'Completed',
      items: 'Sample product',
    };

    const awards = service.calculateForOrder(order, members);

    expect(awards.map((award) => [award.memberId, award.level, award.ratePercent, award.amount])).toEqual([
      ['sponsor-15', 1, 10, 100],
      ['sponsor-93', 2, 5, 50],
      ['sponsor-27', 3, 3, 30],
      ['sponsor-61', 4, 2, 20],
      ['sponsor-44', 5, 1, 10],
    ]);
    expect(awards.reduce((total, award) => total + award.amount, 0)).toBe(210);

    const scenarioFourOrder = { ...order, memberId: 'sponsor-93' };
    const scenarioFiveOrder = { ...order, memberId: 'sponsor-15' };
    expect(service.calculateForOrder(scenarioFourOrder, members).reduce((total, award) => total + award.amount, 0)).toBe(200);
    expect(service.calculateForOrder(scenarioFiveOrder, members).reduce((total, award) => total + award.amount, 0)).toBe(210);
  });

  it('uses configurable rates and ignores incomplete or unpaid orders', () => {
    const service = new CommissionService();
    const members: AdminMember[] = [
      { memberId: 'buyer', sponsorId: 'sponsor', name: 'Buyer', email: 'buyer@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'sponsor', sponsorId: null, name: 'Sponsor', email: 'sponsor@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
    ];
    const order: AdminOrder = {
      id: 'ORD-COMMISSION-2',
      createdAt: '2026-12-17T10:00:00+05:30',
      customerName: 'Buyer',
      memberId: 'buyer',
      email: 'buyer@example.in',
      mobile: '+91 90000 10001',
      amount: 1000,
      paymentStatus: 'Paid',
      status: 'Completed',
      items: 'Sample product',
    };

    service.configureRates({ 1: 12.5, 2: 0 });
    expect(service.calculateForOrder(order, members).map((award) => award.amount)).toEqual([125]);
    expect(service.calculateForOrder({ ...order, status: 'Accepted' }, members)).toEqual([]);
    expect(service.calculateForOrder({ ...order, paymentStatus: 'Pending' }, members)).toEqual([]);
    expect(() => service.configureRates({ 1: 120 })).toThrow(RangeError);
  });

  it('requires an original purchase of at least Rs.1000 and never pays beyond level five', () => {
    const service = new CommissionService();
    const members: AdminMember[] = [
      { memberId: 'A', sponsorId: null, name: 'A', email: 'a@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'B', sponsorId: 'A', name: 'B', email: 'b@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'C', sponsorId: 'B', name: 'C', email: 'c@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'D', sponsorId: 'C', name: 'D', email: 'd@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'E', sponsorId: 'D', name: 'E', email: 'e@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'F', sponsorId: 'E', name: 'F', email: 'f@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
      { memberId: 'G', sponsorId: 'F', name: 'G', email: 'g@example.in', joinedAt: '2026-01-01T10:00:00+05:30', status: 'Active' },
    ];
    const baseOrder: AdminOrder = {
      id: 'ORD-G',
      createdAt: '2026-12-17T10:00:00+05:30',
      customerName: 'G',
      memberId: 'G',
      email: 'g@example.in',
      mobile: '+91 90000 10001',
      amount: 1000,
      paymentStatus: 'Paid',
      status: 'Completed',
      items: 'Sample product',
    };

    expect(service.calculateForOrder({ ...baseOrder, amount: 999 }, members)).toEqual([]);
    const awards = service.calculateForOrder(baseOrder, members);
    expect(awards.map((award) => award.level)).toEqual([1, 2, 3, 4, 5]);
    expect(awards.reduce((total, award) => total + award.amount, 0)).toBe(210);
  });
});
