import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MemberMockDataService } from '../../services/member-mock-data.service';

@Component({
  imports: [RouterLink],
  selector: 'app-login-page',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class LoginPage {
  private readonly router = inject(Router);
  protected readonly auth = inject(MemberMockDataService);
  protected readonly loginError = signal('');

  protected submitLogin(event: SubmitEvent): void {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const identifier = String(data.get('memberId') ?? '');
    const password = String(data.get('password') ?? '');
    const member = this.auth.login(identifier, password);
    if (!member) {
      this.loginError.set('Member ID/username or password is incorrect.');
      return;
    }
    this.loginError.set('');
    void this.router.navigate(['/member/dashboard']);
  }
}
