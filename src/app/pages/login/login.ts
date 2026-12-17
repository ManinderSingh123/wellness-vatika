import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-login-page',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class LoginPage {
  private readonly router = inject(Router);

  protected openMemberPreview(event: SubmitEvent): void {
    event.preventDefault();
    void this.router.navigate(['/member/dashboard']);
  }
}
