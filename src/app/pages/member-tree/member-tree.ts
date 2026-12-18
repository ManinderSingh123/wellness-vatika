import { Component, computed, effect, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';
import { MemberMockDataService, MockMemberAccount } from '../../services/member-mock-data.service';

interface TreeNode {
  member: MockMemberAccount;
  children: TreeNode[];
}

@Component({
  imports: [MemberSidebar, RouterLink, NgTemplateOutlet],
  selector: 'app-member-tree',
  templateUrl: './member-tree.html',
  styleUrl: './member-tree.scss',
})
export class MemberTree {
  private readonly router = inject(Router);
  protected readonly auth = inject(MemberMockDataService);
  protected readonly menuOpen = signal(false);
  protected readonly expandedMemberIds = signal<Set<string>>(new Set());
  protected readonly viewMode = signal<'chart' | 'list'>('chart');
  protected readonly jumpValue = signal('');
  protected readonly jumpMessage = signal('');
  protected readonly focusedMemberId = signal<string | null>(null);

  protected readonly tree = computed<TreeNode[]>(() => {
    const current = this.auth.currentUser();
    if (!current) return [];
    return [this.buildNode(current.memberId)];
  });

  protected readonly directCount = computed(() => {
    const current = this.auth.currentUser();
    return current ? this.auth.downlineCount(current.memberId) : 0;
  });

  protected readonly teamCount = computed(() => this.countNodes(this.tree()));

  constructor() {
    effect(() => {
      if (!this.auth.loading() && !this.auth.currentUser()) {
        void this.router.navigate(['/login']);
        return;
      }
      const current = this.auth.currentUser();
      if (current && this.expandedMemberIds().size === 0) {
        this.expandedMemberIds.set(new Set([current.memberId]));
      }
    });
  }

  protected setMenuOpen(isOpen: boolean): void {
    this.menuOpen.set(isOpen);
  }

  protected setViewMode(mode: 'chart' | 'list'): void {
    this.viewMode.set(mode);
  }

  protected jumpToMember(): void {
    const current = this.auth.currentUser();
    const identifier = this.jumpValue().trim();
    if (!current || !identifier) {
      this.jumpMessage.set('Enter a member ID in your hierarchy.');
      return;
    }
    const member = this.auth.members().find((item) =>
      item.memberId.toLowerCase() === identifier.toLowerCase() ||
      item.username.toLowerCase() === identifier.toLowerCase(),
    );
    if (!member) {
      this.jumpMessage.set('Member not found.');
      return;
    }
    if (member.memberId !== current.memberId && !this.isDescendantOf(member.memberId, current.memberId)) {
      this.jumpMessage.set('Jump allowed only within your hierarchy.');
      return;
    }
    this.focusedMemberId.set(member.memberId);
    const targetNode = this.buildNode(member.memberId);
    const expanded = new Set<string>();
    const expandNode = (node: TreeNode): void => {
      expanded.add(node.member.memberId);
      node.children.forEach(expandNode);
    };
    expandNode(targetNode);
    this.expandedMemberIds.set(expanded);
    this.jumpMessage.set(`Showing hierarchy for ${member.name}.`);
  }

  protected resetJump(): void {
    const current = this.auth.currentUser();
    this.focusedMemberId.set(current?.memberId ?? null);
    this.jumpValue.set('');
    this.jumpMessage.set('');
  }

  protected visibleTree = computed<TreeNode[]>(() => {
    const current = this.auth.currentUser();
    if (!current) return [];
    const rootId = this.focusedMemberId() ?? current.memberId;
    if (rootId !== current.memberId && !this.isDescendantOf(rootId, current.memberId)) return [this.buildNode(current.memberId)];
    return [this.buildNode(rootId)];
  });

  protected flatMembers = computed(() => {
    const flatten = (nodes: readonly TreeNode[]): MockMemberAccount[] =>
      nodes.flatMap((node) => [node.member, ...flatten(node.children)]);
    return flatten(this.visibleTree());
  });

  private isDescendantOf(memberId: string, ancestorId: string): boolean {
    const membersById = new Map(this.auth.members().map((member) => [member.memberId, member]));
    let current = membersById.get(memberId);
    const visited = new Set<string>();
    while (current?.sponsorId) {
      if (current.sponsorId === ancestorId) return true;
      if (visited.has(current.memberId)) return false;
      visited.add(current.memberId);
      current = membersById.get(current.sponsorId);
    }
    return false;
  }

  protected hasChildren(node: TreeNode): boolean {
    return node.children.length > 0;
  }

  protected isExpanded(memberId: string): boolean {
    return this.expandedMemberIds().has(memberId);
  }

  protected toggleNode(memberId: string): void {
    this.expandedMemberIds.update((expanded) => {
      const next = new Set(expanded);
      if (next.has(memberId)) next.delete(memberId);
      else next.add(memberId);
      return next;
    });
  }

  protected removeMember(memberId: string, event: Event): void {
    event.stopPropagation();
    if (memberId === 'WV1000') return;
    if (!confirm(`Remove ${memberId} and members sponsored below it?`)) return;
    this.auth.removeMember(memberId);
  }

  private buildNode(memberId: string): TreeNode {
    const member = this.auth.members().find((candidate) => candidate.memberId === memberId);
    if (!member) throw new Error(`Member ${memberId} was not found.`);
    const children = this.auth.members()
      .filter((candidate) => candidate.sponsorId === memberId)
      .map((candidate) => this.buildNode(candidate.memberId));
    return { member, children };
  }

  private countNodes(nodes: readonly TreeNode[]): number {
    return nodes.reduce((total, node) => total + 1 + this.countNodes(node.children), 0);
  }
}
