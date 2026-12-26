import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../environments/environment';
import { AuthResponse, User } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly tokenState = signal<string | null>(this.readToken());
  private readonly userState = signal<User | null>(null);
  readonly user = this.userState.asReadonly();

  hasToken(): boolean {
    return !!this.tokenState();
  }

  getToken(): string | null {
    return this.tokenState();
  }

  register(request: {
    email: string;
    password: string;
    companyName: string;
    firstName: string;
    lastName: string;
    fullName: string;
  }): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register`, request)
      .pipe(tap((response) => this.setSession(response)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(tap((response) => this.setSession(response)));
  }

  loadCurrentUser(): Observable<User> {
    const user = this.userState();
    if (user) return of(user);
    return this.http.get<User>(`${environment.apiUrl}/users/me`).pipe(
      tap((currentUser) => this.userState.set(currentUser)),
    );
  }

  logout(): void {
    this.clearSession();
  }

  clearSession(): void {
    this.tokenState.set(null);
    this.userState.set(null);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('reviewsense.token');
    }
  }

  updateUser(user: User): void {
    this.userState.set(user);
  }

  private setSession(response: AuthResponse): void {
    this.tokenState.set(response.token);
    this.userState.set(response.user);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('reviewsense.token', response.token);
    }
  }

  private readToken(): string | null {
    return isPlatformBrowser(this.platformId) ? localStorage.getItem('reviewsense.token') : null;
  }
}
