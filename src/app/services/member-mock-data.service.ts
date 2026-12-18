import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';

export type MemberStatus = 'Active' | 'Inactive';

export interface MockMemberAccount {
  memberId: string;
  username: string;
  password: string;
  name: string;
  email: string;
  sponsorId: string | null;
  joinedAt: string;
  status: MemberStatus;
}

export interface MockPurchase {
  id: string;
  memberId: string;
  amount: number;
  status: 'Completed' | 'Pending' | 'Cancelled';
  purchasedAt: string;
  items?: string[];
  commissionScope?: 'NetworkLevels' | 'FullStore';
}

export interface MockCommission {
  id: string;
  memberId: string;
  fromMemberId: string;
  level: number;
  amount: number;
  status: 'Processed' | 'Pending';
  earnedAt: string;
}

interface MemberDataFile {
  members: MockMemberAccount[];
  purchases: MockPurchase[];
  commissions: MockCommission[];
}

const MEMBERS_STORAGE_KEY = 'wellness-vatika-members';
const SESSION_STORAGE_KEY = 'wellness-vatika-current-member';
const SEED_INITIALIZED_STORAGE_KEY = 'wellness-vatika-seed-initialized';
const CHAIN_SEED_VERSION_KEY = 'wellness-vatika-referral-chain-version';
const CHAIN_SEED_VERSION = 'a-g-five-level-full-store-v6';
const PURCHASES_STORAGE_KEY = 'wellness-vatika-purchases';
const COMMISSIONS_STORAGE_KEY = 'wellness-vatika-commissions';

@Injectable({ providedIn: 'root' })
export class MemberMockDataService {
  private readonly http = inject(HttpClient);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly members = signal<MockMemberAccount[]>([]);
  readonly purchases = signal<MockPurchase[]>([]);
  readonly commissions = signal<MockCommission[]>([]);
  readonly currentMemberId = signal<string | null>(null);
  readonly currentUser = computed(() =>
    this.members().find((member) => member.memberId === this.currentMemberId()) ?? null,
  );

  constructor() {
    const storedMembers = this.readStoredMembers();
    const storedSession = sessionStorage.getItem(SESSION_STORAGE_KEY);
    window.addEventListener('storage', (event) => this.handleStorageEvent(event));

    if (storedMembers) {
      if (localStorage.getItem(CHAIN_SEED_VERSION_KEY) !== CHAIN_SEED_VERSION) {
        this.http.get<MemberDataFile>('/mock-data/member-data.json').subscribe({
          next: (data) => {
            const seedIds = new Set(data.members.map((member) => member.memberId));
            const additionalMembers = storedMembers.filter((member) =>
              !seedIds.has(member.memberId) &&
              Number(member.memberId.replace(/\D/g, '')) > 1010,
            );
            const members = [...data.members, ...additionalMembers];
            this.members.set(members);
            const purchases = data.purchases ?? [];
            const commissions = data.commissions ?? [];
            this.purchases.set(purchases);
            this.commissions.set(commissions);
            localStorage.setItem('wellness-vatika-purchases', JSON.stringify(purchases));
            localStorage.setItem('wellness-vatika-commissions', JSON.stringify(commissions));
            this.reconcileStoredPurchases();
            this.currentMemberId.set(storedSession);
            localStorage.setItem(MEMBERS_STORAGE_KEY, JSON.stringify(members));
            localStorage.setItem(SEED_INITIALIZED_STORAGE_KEY, 'true');
            localStorage.setItem(CHAIN_SEED_VERSION_KEY, CHAIN_SEED_VERSION);
            this.loading.set(false);
          },
          error: () => {
            this.members.set(storedMembers);
            this.currentMemberId.set(storedSession);
            this.loading.set(false);
          },
        });
      } else {
        this.members.set(storedMembers);
        this.loadDashboardData();
        this.currentMemberId.set(storedSession);
        this.loading.set(false);
      }
      return;
    }

    this.http.get<MemberDataFile>('/mock-data/member-data.json').subscribe({
      next: (data) => {
        this.members.set(data.members);
        this.purchases.set(this.readStoredPurchases() ?? data.purchases ?? []);
        this.commissions.set(this.readStoredCommissions() ?? data.commissions ?? []);
        this.reconcileStoredPurchases();
        this.currentMemberId.set(storedSession);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('Unable to load member mock data.', error);
        this.loadError.set('Member mock data could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  login(identifier: string, password: string): MockMemberAccount | null {
    const normalizedIdentifier = identifier.trim().toLowerCase();
    const member = this.members().find((candidate) =>
      candidate.memberId.toLowerCase() === normalizedIdentifier ||
      candidate.username.toLowerCase() === normalizedIdentifier,
    );
    if (!member || member.password !== password) return null;

    this.currentMemberId.set(member.memberId);
    sessionStorage.setItem(SESSION_STORAGE_KEY, member.memberId);
    return member;
  }

  logout(): void {
    this.currentMemberId.set(null);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }

  register(input: {
    name: string;
    username: string;
    email: string;
    password: string;
    sponsorId: string | null;
  }): { member: MockMemberAccount | null; error: string | null } {
    const name = input.name.trim();
    const username = input.username.trim();
    const email = input.email.trim();
    if (!name || !username || !email || !input.password) {
      return { member: null, error: 'Name, username, email and password are required.' };
    }

    const normalizedUsername = username.toLowerCase();
    if (this.members().some((member) => member.username.toLowerCase() === normalizedUsername)) {
      return { member: null, error: 'That username is already registered.' };
    }

    const sponsorId = input.sponsorId?.trim() || null;
    if (sponsorId && !this.members().some((member) => member.memberId === sponsorId)) {
      return { member: null, error: 'Sponsor ID was not found.' };
    }

    const member: MockMemberAccount = {
      memberId: this.nextMemberId(),
      username,
      password: input.password,
      name,
      email,
      sponsorId,
      joinedAt: new Date().toISOString(),
      status: 'Active',
    };
    this.members.update((members) => [...members, member]);
    this.persistMembers();
    return { member, error: null };
  }

  downlineCount(memberId: string): number {
    return this.members().filter((member) => member.sponsorId === memberId).length;
  }

  descendantCount(memberId: string, maximumLevel = 5): number {
    const counts = this.levelCounts(memberId, maximumLevel);
    return Object.values(counts).reduce((total, count) => total + count, 0);
  }

  levelCounts(memberId: string, maximumLevel = 5): Record<number, number> {
    const counts: Record<number, number> = {};
    for (let level = 1; level <= maximumLevel; level += 1) counts[level] = 0;
    let frontier = [memberId];
    const visited = new Set(frontier);
    for (let level = 1; level <= maximumLevel; level += 1) {
      const next = this.members()
        .filter((member) => member.sponsorId && frontier.includes(member.sponsorId) && !visited.has(member.memberId))
        .map((member) => member.memberId);
      counts[level] = next.length;
      next.forEach((id) => visited.add(id));
      frontier = next;
    }
    return counts;
  }

  memberPurchases(memberId: string): MockPurchase[] {
    return this.purchases().filter((purchase) =>
      purchase.memberId === memberId && purchase.status === 'Completed',
    );
  }

  memberCommissions(memberId: string): MockCommission[] {
    return this.commissions().filter((commission) =>
      commission.memberId === memberId,
    );
  }

  addCompletedPurchase(input: {
    memberId: string;
    amount: number;
    items: string[];
    commissionScope?: 'NetworkLevels' | 'FullStore';
    sponsorId?: string | null;
  }): MockPurchase {
    const purchase: MockPurchase = {
      id: `PUR-DEMO-${Date.now()}`,
      memberId: input.memberId,
      amount: input.amount,
      status: 'Completed',
      purchasedAt: new Date().toISOString(),
      commissionScope: input.commissionScope ?? 'NetworkLevels',
    };
    this.purchases.update((purchases) => [...purchases, purchase]);
    this.persistPurchases();

    const itemsKey = `wellness-vatika-purchase-items-${purchase.id}`;
    localStorage.setItem(itemsKey, JSON.stringify(input.items));
    this.generateSponsorCommissions(purchase, input.sponsorId);
    return purchase;
  }

  private generateSponsorCommissions(purchase: MockPurchase, sponsorOverride?: string | null): void {
    if (purchase.amount < 1000 || purchase.status !== 'Completed') return;

    const fullStorePurchase = purchase.commissionScope === 'FullStore';
    const rates: Record<number, number> = fullStorePurchase
      ? { 1: 10 }
      : { 1: 10, 2: 5, 3: 3, 4: 2, 5: 1 };
    const membersById = new Map(this.members().map((member) => [member.memberId, member]));
    const buyer = membersById.get(purchase.memberId);
    if (!buyer && !sponsorOverride) return;

    const visited = new Set([purchase.memberId]);
    const generated: MockCommission[] = [];
    let sponsorId = sponsorOverride ?? buyer?.sponsorId ?? null;

    const maximumLevel = fullStorePurchase ? 1 : 5;
    for (let level = 1; sponsorId && level <= maximumLevel; level += 1) {
      if (visited.has(sponsorId)) break;
      const sponsor = membersById.get(sponsorId);
      if (!sponsor) break;
      visited.add(sponsorId);

      const amount = Math.round((purchase.amount * rates[level]) / 100 * 100) / 100;
      if (amount > 0) {
        generated.push({
          id: `COM-DEMO-${purchase.id}-L${level}-${sponsor.memberId}`,
          memberId: sponsor.memberId,
          fromMemberId: purchase.memberId,
          level,
          amount,
          status: 'Pending',
          earnedAt: purchase.purchasedAt,
        });
      }
      sponsorId = sponsor.sponsorId;
    }

    if (generated.length === 0) return;
    const existingIds = new Set(this.commissions().map((commission) => commission.id));
    this.commissions.update((commissions) => [
      ...commissions,
      ...generated.filter((commission) => !existingIds.has(commission.id)),
    ]);
    this.persistCommissions();
  }

  purchaseItems(purchaseId: string): string[] {
    try {
      const items = JSON.parse(localStorage.getItem(`wellness-vatika-purchase-items-${purchaseId}`) ?? '[]') as unknown;
      return Array.isArray(items) ? items.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }

  private persistPurchases(): void {
    localStorage.setItem(PURCHASES_STORAGE_KEY, JSON.stringify(this.purchases()));
  }

  private persistCommissions(): void {
    localStorage.setItem(COMMISSIONS_STORAGE_KEY, JSON.stringify(this.commissions()));
  }

  private handleStorageEvent(event: StorageEvent): void {
    if (event.storageArea !== localStorage) return;
    if (event.key === MEMBERS_STORAGE_KEY) {
      const members = this.readStoredMembers();
      if (members) this.members.set(members);
    }
    if (event.key === PURCHASES_STORAGE_KEY) {
      const purchases = this.readStoredPurchases();
      if (purchases) this.purchases.set(purchases);
    }
    if (event.key === COMMISSIONS_STORAGE_KEY) {
      const commissions = this.readStoredCommissions();
      if (commissions) this.commissions.set(commissions);
    }
  }

  private loadDashboardData(): void {
    this.http.get<MemberDataFile>('/mock-data/member-data.json').subscribe({
      next: (data) => {
        const storedPurchases = this.readStoredPurchases();
        this.purchases.set(storedPurchases ?? data.purchases ?? []);
        this.commissions.set(this.readStoredCommissions() ?? data.commissions ?? []);
        this.reconcileStoredPurchases();
      },
    });
  }

  private reconcileStoredPurchases(): void {
    for (const purchase of this.purchases().filter((item) => item.status === 'Completed')) {
      this.generateSponsorCommissions(purchase);
    }
  }

  private readStoredPurchases(): MockPurchase[] | null {
    const stored = localStorage.getItem(PURCHASES_STORAGE_KEY);
    if (!stored) return null;
    try {
      const parsed = JSON.parse(stored) as unknown;
      return Array.isArray(parsed) ? parsed as MockPurchase[] : null;
    } catch {
      return null;
    }
  }

  removeMember(memberId: string): boolean {
    if (memberId === 'WV1000') return false;
    const exists = this.members().some((member) => member.memberId === memberId);
    if (!exists) return false;

    const removedIds = new Set([memberId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const member of this.members()) {
        if (member.sponsorId && removedIds.has(member.sponsorId) && !removedIds.has(member.memberId)) {
          removedIds.add(member.memberId);
          changed = true;
        }
      }
    }

    this.members.update((members) => members.filter((member) => !removedIds.has(member.memberId)));
    if (removedIds.has(this.currentMemberId() ?? '')) {
      this.logout();
    }
    this.persistMembers();
    return true;
  }

  private nextMemberId(): string {
    const usedNumbers = this.members()
      .map((member) => Number(member.memberId.replace(/\D/g, '')))
      .filter(Number.isFinite);
    return `WV${Math.max(1000, ...usedNumbers) + 1}`;
  }

  private persistMembers(): void {
    localStorage.setItem(MEMBERS_STORAGE_KEY, JSON.stringify(this.members()));
    localStorage.setItem(SEED_INITIALIZED_STORAGE_KEY, 'true');
    localStorage.setItem(CHAIN_SEED_VERSION_KEY, CHAIN_SEED_VERSION);
  }

  private readStoredMembers(): MockMemberAccount[] | null {
    const stored = localStorage.getItem(MEMBERS_STORAGE_KEY);
    if (!stored) return null;
    try {
      const parsed = JSON.parse(stored) as unknown;
      if (!Array.isArray(parsed)) return null;
      const members = (parsed as MockMemberAccount[]).filter(
        (member) => member.name.trim().toLowerCase() !== 'rahul dev',
      );
      localStorage.setItem(MEMBERS_STORAGE_KEY, JSON.stringify(members));
      return members;
    } catch {
      localStorage.removeItem(MEMBERS_STORAGE_KEY);
      return null;
    }
  }

  private readStoredCommissions(): MockCommission[] | null {
    const stored = localStorage.getItem(COMMISSIONS_STORAGE_KEY);
    if (!stored) return null;
    try {
      const parsed = JSON.parse(stored) as unknown;
      return Array.isArray(parsed) ? parsed as MockCommission[] : null;
    } catch {
      return null;
    }
  }
}
