import { Component, inject } from '@angular/core';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-dashboard',
  template: `
    <section class="dashboard">
      <p class="eyebrow">YOUR WORKSPACE</p>
      <h1>Welcome, {{ auth.session()?.user?.fullName }}.</h1>
      <p class="dashboard-copy">
        You’re signed in to ReviewSense. Your customer feedback workspace is ready.
      </p>
      <article class="welcome-card">
        <span class="welcome-icon" aria-hidden="true">✦</span>
        <div>
          <h2>Your insights start here</h2>
          <p>Once reviews are connected, your team’s feedback and analysis will appear here.</p>
        </div>
      </article>
    </section>
  `,
  styles: `
    .dashboard {
      margin: 0 auto;
      max-width: 70rem;
      padding: clamp(3rem, 8vw, 6rem) 2rem;
    }

    .eyebrow {
      color: #18736a;
      font-size: 0.72rem;
      font-weight: 750;
      letter-spacing: 0.14em;
      margin: 0 0 1rem;
    }

    h1 {
      color: #17243b;
      font-size: clamp(2.2rem, 5vw, 3.6rem);
      letter-spacing: -0.06em;
      margin: 0;
    }

    .dashboard-copy {
      color: #647184;
      font-size: 1rem;
      line-height: 1.7;
      margin: 1rem 0 2.5rem;
    }

    .welcome-card {
      align-items: flex-start;
      background: #fff;
      border: 1px solid #e8ebed;
      border-radius: 1rem;
      box-shadow: 0 16px 45px rgb(23 36 59 / 5%);
      display: flex;
      gap: 1rem;
      max-width: 42rem;
      padding: 1.5rem;
    }

    .welcome-icon {
      align-items: center;
      background: #e3f2ee;
      border-radius: 0.7rem;
      color: #18736a;
      display: inline-flex;
      flex: 0 0 2.5rem;
      height: 2.5rem;
      justify-content: center;
    }

    .welcome-card h2 {
      color: #243248;
      font-size: 1.05rem;
      margin: 0.1rem 0 0.45rem;
    }

    .welcome-card p {
      color: #718095;
      line-height: 1.6;
      margin: 0;
    }
  `,
})
export class DashboardComponent {
  protected readonly auth = inject(AuthService);
}
