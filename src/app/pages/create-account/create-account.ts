import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MemberSidebar } from '../../shared/member-sidebar/member-sidebar';

@Component({
  imports: [MemberSidebar, RouterLink],
  selector: 'app-create-account',
  templateUrl: './create-account.html',
})
export class CreateAccountPage {
  protected readonly menuOpen = signal(false);
  protected readonly passwordVisible = signal(false);
  protected readonly formMessage = signal('');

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

    form.reset();
    this.passwordVisible.set(false);
    this.formMessage.set('Preview only: account creation is not connected yet. No account was created.');
  }
}
