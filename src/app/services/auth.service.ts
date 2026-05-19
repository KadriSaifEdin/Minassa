import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, of, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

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
      tap(res => this.saveSession(res)),
      catchError(err => {
        if (err.status === 0) {
          console.warn('Backend is offline. Using local mock signup with database persistence.');
          
          let db: any[] = [];
          const storedDb = localStorage.getItem('minassa_users_db');
          if (storedDb) {
            try { db = JSON.parse(storedDb); } catch { db = []; }
          }
          
          if (db.some(u => u.email.toLowerCase() === payload.email.toLowerCase())) {
            return throwError(() => ({ error: { message: 'Cet email est déjà enregistré.' } }));
          }

          const newUser = {
            id: 'user-' + Date.now(),
            firstName: payload.firstName,
            lastName: payload.lastName,
            email: payload.email.toLowerCase(),
            password: payload.password,
            role: payload.role
          };
          db.push(newUser);
          localStorage.setItem('minassa_users_db', JSON.stringify(db));

          const mockRes: AuthResponse = {
            token: 'mock-jwt-token-' + newUser.id,
            user: {
              id: newUser.id,
              firstName: newUser.firstName,
              lastName: newUser.lastName,
              email: newUser.email,
              role: newUser.role
            },
            role: newUser.role
          };
          this.saveSession(mockRes);
          return of(mockRes);
        }
        return throwError(() => err);
      })
    );
  }

  // ── Signin ──────────────────────────────────────────────────────────
  signin(email: string, password: string, role?: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/signin`, { email, password }).pipe(
      tap(res => this.saveSession(res)),
      catchError(err => {
        if (err.status === 0) {
          console.warn('Backend is offline. Checking local mock database credentials.');
          
          let db: any[] = [];
          const storedDb = localStorage.getItem('minassa_users_db');
          if (storedDb) {
            try { db = JSON.parse(storedDb); } catch { db = []; }
          }

          // Prepopulate default accounts if empty
          if (db.length === 0) {
            db = [
              { id: 't-1', firstName: 'Mohamed', lastName: 'Salah', email: 'teacher@minassa.tn', password: '123', role: 'teacher' },
              { id: 's-1', firstName: 'Youssef', lastName: 'Ammar', email: 'youssef@minassa.tn', password: '123', role: 'student' },
              { id: 's-2', firstName: 'Lina', lastName: 'Belhaj', email: 'lina@minassa.tn', password: '123', role: 'student' }
            ];
            localStorage.setItem('minassa_users_db', JSON.stringify(db));
          }

          const matched = db.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
          if (!matched) {
            return throwError(() => ({ error: { message: 'Email ou mot de passe incorrect.' } }));
          }

          if (role && matched.role !== role) {
            return throwError(() => ({ error: { message: `Ce compte n'est pas enregistré en tant que ${role === 'teacher' ? 'Enseignant' : 'Étudiant'}.` } }));
          }

          const mockRes: AuthResponse = {
            token: 'mock-jwt-token-' + matched.id,
            user: {
              id: matched.id,
              firstName: matched.firstName,
              lastName: matched.lastName,
              email: matched.email,
              role: matched.role
            },
            role: matched.role
          };
          this.saveSession(mockRes);
          return of(mockRes);
        }
        return throwError(() => err);
      })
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
