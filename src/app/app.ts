import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './auth.service';
import { User } from './models';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected logout(): void {
    if (!window.confirm('Are you sure you want to log out?')) return;
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  protected displayName(user: User): string {
    return [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email;
  }
}
