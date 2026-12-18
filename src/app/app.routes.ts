import { Routes } from '@angular/router';
import { HomePage } from './pages/home/home';
import { LoginPage } from './pages/login/login';
import { MemberDashboard } from './pages/member-dashboard/member-dashboard';
import { CreateAccountPage } from './pages/create-account/create-account';
import { MemberTree } from './pages/member-tree/member-tree';
import { MemberShop } from './pages/member-shop/member-shop';
import { MemberProduct } from './pages/member-product/member-product';
import { MemberCart } from './pages/member-cart/member-cart';
import { MemberCheckout } from './pages/member-checkout/member-checkout';
import { MemberDashboardDetail } from './pages/member-dashboard-detail/member-dashboard-detail';
import { MemberOrders } from './pages/member-orders/member-orders';
import { PublicShop } from './pages/public-shop/public-shop';
import { MemberBank } from './pages/member-bank/member-bank';
import { MemberWithdraw } from './pages/member-withdraw/member-withdraw';
import { AdminUsers } from './pages/admin-users/admin-users';
import { AdminWithdrawals } from './pages/admin-withdrawals/admin-withdrawals';
import { AdminPayouts } from './pages/admin-payouts/admin-payouts';
import { AdminDashboard } from './pages/admin-dashboard/admin-dashboard';
import { AdminShell } from './pages/admin-dashboard/admin-shell';
import { AdminOrders } from './pages/admin-dashboard/admin-orders';
import { AdminProducts } from './pages/admin-dashboard/admin-products';
import { AdminStockManager } from './pages/admin-dashboard/admin-stock-manager';
import { AdminCategories } from './pages/admin-dashboard/admin-categories';

export const routes: Routes = [
  { path: '', component: HomePage, title: 'Wellness Vatika | Everyday, naturally' },
  { path: 'login', component: LoginPage, title: 'Member sign in | Wellness Vatika' },
  { path: 'shop', component: PublicShop, title: 'Shop products | Wellness Vatika' },
  {
    path: 'member/dashboard',
    component: MemberDashboard,
    title: 'Your garden | Wellness Vatika',
  },
  {
    path: 'member/dashboard/:section',
    component: MemberDashboardDetail,
    title: 'Dashboard details | Wellness Vatika',
  },
  {
    path: 'member/register-user',
    component: CreateAccountPage,
    title: 'Register new user | Wellness Vatika',
  },
  {
    path: 'member/tree',
    component: MemberTree,
    title: 'Referral tree | Wellness Vatika',
  },
  {
    path: 'member/shop',
    component: MemberShop,
    title: 'Shop products | Wellness Vatika',
  },
  {
    path: 'member/shop/:id',
    component: MemberProduct,
    title: 'Product details | Wellness Vatika',
  },
  {
    path: 'member/cart',
    component: MemberCart,
    title: 'Cart & checkout | Wellness Vatika',
  },
  {
    path: 'member/checkout',
    component: MemberCheckout,
    title: 'Checkout | Wellness Vatika',
  },
  {
    path: 'member/orders',
    component: MemberOrders,
    title: 'My orders | Wellness Vatika',
  },
  { path: 'member/bank-details', component: MemberBank, title: 'Bank & KYC | Wellness Vatika' },
  { path: 'member/withdraw', component: MemberWithdraw, title: 'Withdraw funds | Wellness Vatika' },
  {
    path: 'admin',
    component: AdminShell,
    children: [
      { path: 'dashboard', component: AdminDashboard, title: 'Admin dashboard | Wellness Vatika' },
      { path: 'ecommerce/orders', component: AdminOrders, title: 'Orders | Wellness Vatika' },
      { path: 'ecommerce/products', component: AdminProducts, title: 'Products | Wellness Vatika' },
      { path: 'ecommerce/stock', component: AdminStockManager, title: 'Stock manager | Wellness Vatika' },
      { path: 'ecommerce/categories', component: AdminCategories, title: 'Categories | Wellness Vatika' },
      { path: 'users', component: AdminUsers, title: 'Users | Wellness Vatika' },
      { path: 'withdrawals', component: AdminWithdrawals, title: 'Withdrawal requests | Wellness Vatika' },
      { path: 'payouts', component: AdminPayouts, title: 'Payouts | Wellness Vatika' },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: '' },
];
