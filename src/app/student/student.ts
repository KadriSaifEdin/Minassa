import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ApiService } from '../services/api.service';
import { AuthService } from '../services/auth.service';

interface StudentInfo {
  name: string;
  initials: string;
  email: string;
}

interface Stats {
  courses: number;
  live: number;
  videos: number;
  hours: number;
  certs: number;
}

@Component({
  selector: 'app-student',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './student.html',
  styleUrl: './student.css',
  encapsulation: ViewEncapsulation.None,
})
export class Student implements OnInit {

  constructor(
    private router: Router,
    private api: ApiService,
    private auth: AuthService
  ) {}

  student: StudentInfo = {
    name: 'Youssef Ammar',
    initials: 'YA',
    email: 'youssef@minassa.tn',
  };

  stats: Stats = { courses: 0, live: 0, videos: 0, hours: 0, certs: 0 };

  done: Record<string, boolean> = {
    course: false, live: false, video: false, cert: false,
  };

  bumping: Record<string, boolean> = {
    courses: false, live: false, videos: false, hours: false, certs: false,
  };

  toastMsg = '';
  toastVisible = false;
  private toastTimer: any;

  ngOnInit(): void {
    this.loadDashboard();
  }

  private loadDashboard(): void {
    this.api.getStudentDashboard().subscribe({
      next: (data) => {
        if (data.student) this.student = data.student;
        if (data.stats) this.stats = { ...this.stats, ...data.stats };
      },
      error: () => {
        // Backend offline — keep default zeros
      }
    });
  }

  // ── Actions ──────────────────────────────────────────────

  joinCourse(): void {
    this.api.joinCourse().subscribe({
      next: (data) => {
        if (data.stats) this.stats = { ...this.stats, ...data.stats };
        else { this.stats.courses++; this.stats.hours = parseFloat((this.stats.hours + 1.5).toFixed(1)); }
        this.done['course'] = true;
        this.triggerBump('courses');
        this.triggerBump('hours');
      },
      error: () => {
        this.stats.courses++;
        this.stats.hours = parseFloat((this.stats.hours + 1.5).toFixed(1));
        this.done['course'] = true;
        this.triggerBump('courses');
        this.triggerBump('hours');
      }
    });
    this.showToast('✅ Cours rejoint ! +1.5h ajoutées');
  }

  joinLive(): void {
    this.api.joinLive().subscribe({
      next: (data) => {
        if (data.stats) this.stats = { ...this.stats, ...data.stats };
        else { this.stats.live++; this.stats.hours = parseFloat((this.stats.hours + 1).toFixed(1)); }
        this.done['live'] = true;
        this.triggerBump('live');
        this.triggerBump('hours');
      },
      error: () => {
        this.stats.live++;
        this.stats.hours = parseFloat((this.stats.hours + 1).toFixed(1));
        this.done['live'] = true;
        this.triggerBump('live');
        this.triggerBump('hours');
      }
    });
    this.showToast('📡 Redirection vers le live…');
    setTimeout(() => this.router.navigate(['/live']), 800);
  }

  watchVideo(): void {
    this.api.watchVideo().subscribe({
      next: (data) => {
        if (data.stats) this.stats = { ...this.stats, ...data.stats };
        else { this.stats.videos++; this.stats.hours = parseFloat((this.stats.hours + 0.5).toFixed(1)); }
        this.done['video'] = true;
        this.triggerBump('videos');
        this.triggerBump('hours');
      },
      error: () => {
        this.stats.videos++;
        this.stats.hours = parseFloat((this.stats.hours + 0.5).toFixed(1));
        this.done['video'] = true;
        this.triggerBump('videos');
        this.triggerBump('hours');
      }
    });
    this.showToast('🎬 Vidéo regardée ! +0.5h ajoutée');
  }

  viewCerts(): void {
    this.api.earnCert().subscribe({
      next: (data) => {
        if (data.stats) this.stats = { ...this.stats, ...data.stats };
        else this.stats.certs++;
        this.done['cert'] = true;
        this.triggerBump('certs');
        this.showToast('🏆 Certificat débloqué !');
      },
      error: (err) => {
        this.showToast(err.error?.message || "⚠️ Rejoignez un cours d'abord !");
      }
    });
  }

  // ── Logout ────────────────────────────────────────────────────
  logout(): void {
    this.auth.logout();
  }

  // ── Helpers ───────────────────────────────────────────────────

  private triggerBump(key: string): void {
    this.bumping[key] = true;
    setTimeout(() => (this.bumping[key] = false), 320);
  }

  private showToast(msg: string): void {
    this.toastMsg = msg;
    this.toastVisible = true;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (this.toastVisible = false), 2500);
  }
}