export type OrderStatus = 'Accepted' | 'Pending' | 'Cancelled' | 'Completed';
export type PaymentStatus = 'Paid' | 'Pending';
export type ProductStatus = 'Active' | 'Inactive';
export type MemberStatus = 'Active' | 'Inactive';
export type PayoutType = 'Commission' | 'Withdrawal';
export type PayoutStatus = 'Processed' | 'Pending' | 'Rejected';

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  description: string;
  active: boolean;
  imageUrl?: string;
}

export interface AdminProduct {
  id: number;
  name: string;
  categoryId: number;
  price: number;
  stock: number;
  type: string;
  status: ProductStatus;
  imageUrl?: string;
  description?: string;
  bundleProductIds?: number[];
}

export interface AdminOrder {
  id: string;
  createdAt: string;
  customerName: string;
  memberId: string;
  email: string;
  mobile: string;
  amount: number;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: string;
}

export type CommissionRates = Readonly<Record<number, number>>;

export interface CommissionAward {
  orderId: string;
  memberId: string;
  memberName: string;
  level: number;
  ratePercent: number;
  orderAmount: number;
  amount: number;
}

export interface AdminMember {
  memberId: string;
  name: string;
  email: string;
  joinedAt: string;
  status: MemberStatus;
  sponsorId: string | null;
}

export interface AdminPayout {
  id: string;
  memberId: string;
  memberName: string;
  type: PayoutType;
  amount: number;
  status: PayoutStatus;
  createdAt: string;
  processedAt: string | null;
  orderId?: string;
  level?: number;
  ratePercent?: number;
}

export interface SalesPoint {
  label: string;
  amount: number;
}

export interface AdminDashboardData {
  snapshotLabel: string;
  periodDays: number;
  periodSales: number;
  previousPeriodSales: number;
  salesGrowthPercent: number | null;
  totalSales: number;
  periodJoinings: number;
  previousPeriodJoinings: number;
  joiningsGrowthPercent: number | null;
  totalMembers: number;
  newMembersThisWeek: number;
  activeMembers: number;
  periodPayouts: number;
  previousPeriodPayouts: number;
  payoutGrowthPercent: number | null;
  payoutTransfers: number;
  pendingCommissions: number;
  pendingCommissionCount: number;
  pendingWithdrawals: number;
  pendingWithdrawalCount: number;
  averageOrderValue: number;
  bestSalesDay: string;
  bestSalesDayTotal: number;
  salesTrend: SalesPoint[];
  joiningsTrend: SalesPoint[];
  payoutsTrend: SalesPoint[];
}

export interface AdminMockData {
  snapshotAt: string;
  periodDays: number;
  commissionRates: CommissionRates;
  members: AdminMember[];
  payouts: AdminPayout[];
  categories: AdminCategory[];
  products: AdminProduct[];
  orders: AdminOrder[];
}
