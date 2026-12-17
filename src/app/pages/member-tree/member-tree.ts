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
