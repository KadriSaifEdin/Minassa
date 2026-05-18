import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

const API = 'http://localhost:3000/api';

export interface AuthResponse {
  token: string;
  user: { id: string; firstName: string; lastName: string; email: string; role: string };
  role: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {

  constructor(private http: HttpClient, private router: Router) {}

  // ── Signup ──────────────────────────────────────────────────────────
  signup(payload: {
    firstName: string; lastName: string;
    email: string; password: string; role: string;
  }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/signup`, payload).pipe(
      tap(res => this.saveSession(res))
    );
  }

  // ── Signin ──────────────────────────────────────────────────────────
  signin(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/signin`, { email, password }).pipe(
      tap(res => this.saveSession(res))
    );
  }

  // ── Helpers ─────────────────────────────────────────────────────────
  private saveSession(res: AuthResponse): void {
    localStorage.setItem('minassa_token', res.token);
    localStorage.setItem('minassa_user', JSON.stringify(res.user));
    localStorage.setItem('minassa_role', res.user.role);
  }

  getToken(): string | null {
    return localStorage.getItem('minassa_token');
  }

  getRole(): string | null {
    return localStorage.getItem('minassa_role');
  }

  getUser(): any {
    const u = localStorage.getItem('minassa_user');
    return u ? JSON.parse(u) : null;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    localStorage.removeItem('minassa_token');
    localStorage.removeItem('minassa_user');
    localStorage.removeItem('minassa_role');
    this.router.navigate(['/signin']);
  }
}
