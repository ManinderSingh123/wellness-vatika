export type OrderStatus = 'Accepted' | 'Pending' | 'Cancelled';
export type PaymentStatus = 'Paid' | 'Pending';
export type ProductStatus = 'Active' | 'Inactive';

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  description: string;
  active: boolean;
}

export interface AdminProduct {
  id: number;
  name: string;
  categoryId: number;
  price: number;
  stock: number;
  type: string;
  status: ProductStatus;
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

export interface SalesPoint {
  label: string;
  amount: number;
}

export interface AdminDashboardData {
  periodSales: number;
  periodJoinings: number;
  periodPayouts: number;
  salesGrowthPercent: number;
  totalSales: number;
  totalMembers: number;
  newMembersThisWeek: number;
  activeMembers: number;
  payoutsProcessed: number;
  payoutTransfers: number;
  pendingWithdrawals: number;
  averageOrderValue: number;
  bestSalesDay: string;
  bestSalesDayTotal: number;
  salesTrend: SalesPoint[];
  joiningsTrend: SalesPoint[];
  payoutsTrend: SalesPoint[];
}

export interface AdminMockData {
  dashboard: AdminDashboardData;
  categories: AdminCategory[];
  products: AdminProduct[];
  orders: AdminOrder[];
}
