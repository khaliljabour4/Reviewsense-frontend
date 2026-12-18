import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, of, tap } from 'rxjs';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  enabled: boolean;
  globalRole: string;
}

export interface AuthSession {
  tokenType: string;
  accessToken: string;
  accessTokenExpiresIn: number;
  refreshToken: string;
  user: AuthUser;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sessionState = signal<AuthSession | null>(null);
  readonly session = this.sessionState.asReadonly();

  register(request: RegisterRequest): Observable<AuthUser> {
    return this.http.post<AuthUser>('/api/v1/auth/register', request);
  }

  login(email: string, password: string): Observable<AuthSession> {
    return this.http
      .post<AuthSession>('/api/v1/auth/login', { email, password })
      .pipe(tap((session) => this.sessionState.set(session)));
  }

  logout(): Observable<void> {
    const session = this.sessionState();
    if (!session) {
      return of(void 0);
    }

    return this.http
      .post<void>('/api/v1/auth/logout', { refreshToken: session.refreshToken })
      .pipe(tap(() => this.sessionState.set(null)));
  }
}
