import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminDashboardData, SalesPoint } from './admin-data.models';
import { AdminMockDataService } from './admin-mock-data.service';

type DashboardMetric = 'Sales' | 'Joinings' | 'Payouts';

@Component({
  imports: [RouterLink],
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.html',
})
export class AdminDashboard {
  protected readonly data = inject(AdminMockDataService);
  protected readonly selectedMetric = signal<DashboardMetric>('Sales');
  protected readonly pendingOrderCount = computed(() =>
    this.data.orders().filter((order) => order.status === 'Pending').length,
  );
  protected readonly pendingActionCount = computed(() =>
    this.pendingOrderCount() +
    (this.data.dashboard()?.pendingWithdrawalCount ?? 0) +
    (this.data.dashboard()?.pendingCommissionCount ?? 0),
  );

  protected selectMetric(metric: DashboardMetric): void {
    this.selectedMetric.set(metric);
  }

  protected getSeries(dashboard: AdminDashboardData): SalesPoint[] {
    switch (this.selectedMetric()) {
      case 'Joinings':
        return dashboard.joiningsTrend;
      case 'Payouts':
        return dashboard.payoutsTrend;
      default:
        return dashboard.salesTrend;
    }
  }

  protected getMetricValue(dashboard: AdminDashboardData): number {
    switch (this.selectedMetric()) {
      case 'Joinings':
        return dashboard.periodJoinings;
      case 'Payouts':
        return dashboard.periodPayouts;
      default:
        return dashboard.periodSales;
    }
  }

  protected getGrowthPercent(dashboard: AdminDashboardData): number | null {
    switch (this.selectedMetric()) {
      case 'Joinings':
        return dashboard.joiningsGrowthPercent;
      case 'Payouts':
        return dashboard.payoutGrowthPercent;
      default:
        return dashboard.salesGrowthPercent;
    }
  }

  protected growthLabel(dashboard: AdminDashboardData): string {
    const growth = this.getGrowthPercent(dashboard);
    if (growth === null) return 'No previous-period baseline';
    const arrow = growth > 0 ? '↗' : growth < 0 ? '↘' : '→';
    return `${arrow} ${Math.abs(growth)}%`;
  }

  protected formatMetricValue(value: number): string {
    return this.selectedMetric() === 'Joinings'
      ? new Intl.NumberFormat('en-IN').format(value)
      : this.formatCurrency(value);
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(value);
  }

  protected barHeight(value: number, series: readonly SalesPoint[]): number {
    const maximum = Math.max(...series.map((point) => point.amount), 1);
    return Math.max((value / maximum) * 100, 4);
  }
}
