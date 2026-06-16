import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { AuthResponse, ForgotPasswordResponse, User } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://127.0.0.1:3000/auth';
  private readonly tokenKey = 'metamorphosa_auth_token';

  readonly currentUser = signal<User | null>(null);
  readonly token = signal<string | null>(localStorage.getItem(this.tokenKey));

  constructor(private readonly http: HttpClient) {
    if (this.token()) {
      this.loadCurrentUser();
    }
  }

  register(payload: { name: string; email: string; password: string }) {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/register`, payload)
      .pipe(tap((response) => this.setSession(response)));
  }

  login(payload: { email: string; password: string }) {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/login`, payload)
      .pipe(tap((response) => this.setSession(response)));
  }

  forgotPassword(email: string) {
    return this.http.post<ForgotPasswordResponse>(`${this.apiUrl}/forgot-password`, { email });
  }

  resetPassword(payload: { token: string; password: string }) {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/reset-password`, payload)
      .pipe(tap((response) => this.setSession(response)));
  }

  loadCurrentUser(): void {
    const token = this.token();

    if (!token) {
      return;
    }

    this.http.get<User>(`${this.apiUrl}/me`, { headers: this.authHeaders(token) }).subscribe({
      next: (user) => this.currentUser.set(user),
      error: () => this.logout(),
    });
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    this.token.set(null);
    this.currentUser.set(null);
  }

  private setSession(response: AuthResponse): void {
    localStorage.setItem(this.tokenKey, response.token);
    this.token.set(response.token);
    this.currentUser.set(response.user);
  }

  private authHeaders(token: string): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }
}
