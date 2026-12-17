import { Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';
import { MemberMockDataService } from '../../services/member-mock-data.service';

@Component({
  imports: [MemberSidebar, RouterLink],
  selector: 'app-create-account',
  templateUrl: './create-account.html',
})
export class CreateAccountPage {
  private readonly router = inject(Router);
  protected readonly auth = inject(MemberMockDataService);
  protected readonly menuOpen = signal(false);
  protected readonly passwordVisible = signal(false);
  protected readonly formMessage = signal('');

  constructor() {
    effect(() => {
      if (!this.auth.loading() && !this.auth.currentUser()) {
        void this.router.navigate(['/login']);
      }
    });
  }

  protected setMenuOpen(isOpen: boolean): void {
    this.menuOpen.set(isOpen);
  }

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected submitForm(event: SubmitEvent): void {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);

    if (data.get('password') !== data.get('confirmPassword')) {
      form.reset();
      this.passwordVisible.set(false);
      this.formMessage.set('Passwords do not match. Please try again.');
      return;
    }

    const currentUser = this.auth.currentUser();
    const sponsorId = String(data.get('sponsorId') ?? '').trim() || currentUser?.memberId || null;
    const result = this.auth.register({
      name: String(data.get('fullName') ?? ''),
      username: String(data.get('username') ?? ''),
      email: String(data.get('email') ?? ''),
      password: String(data.get('password') ?? ''),
      sponsorId,
    });

    if (result.error) {
      this.formMessage.set(result.error);
      return;
    }
    form.reset();
    this.passwordVisible.set(false);
    this.formMessage.set(`Account ${result.member?.memberId} / ${result.member?.username} created successfully.`);
  }
}
