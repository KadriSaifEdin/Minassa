import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth.service';
import { Observable } from 'rxjs';

const API = 'http://localhost:3000/api';

@Injectable({ providedIn: 'root' })
export class ApiService {

  constructor(private http: HttpClient, private auth: AuthService) {}

  private headers(): HttpHeaders {
    const token = this.auth.getToken();
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  // ── Teacher ─────────────────────────────────────────────────────────
  getTeacherDashboard(): Observable<any> {
    return this.http.get(`${API}/teacher/dashboard`, { headers: this.headers() });
  }

  uploadCourse(): Observable<any> {
    return this.http.post(`${API}/teacher/upload`, {}, { headers: this.headers() });
  }

  startLiveSession(): Observable<any> {
    return this.http.post(`${API}/teacher/live`, {}, { headers: this.headers() });
  }

  // ── Student ─────────────────────────────────────────────────────────
  getStudentDashboard(): Observable<any> {
    return this.http.get(`${API}/student/dashboard`, { headers: this.headers() });
  }

  joinCourse(): Observable<any> {
    return this.http.post(`${API}/student/join-course`, {}, { headers: this.headers() });
  }

  joinLive(): Observable<any> {
    return this.http.post(`${API}/student/join-live`, {}, { headers: this.headers() });
  }

  watchVideo(): Observable<any> {
    return this.http.post(`${API}/student/watch-video`, {}, { headers: this.headers() });
  }

  earnCert(): Observable<any> {
    return this.http.post(`${API}/student/earn-cert`, {}, { headers: this.headers() });
  }
}
