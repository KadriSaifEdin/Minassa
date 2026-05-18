import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ApiService } from '../services/api.service';
import { AuthService } from '../services/auth.service';

interface TeacherProfile {
  name: string;
  email: string;
  initials: string;
}

interface Stats {
  courses: number;
  videos: number;
  lives: number;
  students: number;
  engage: number;
}

@Component({
  selector: 'app-teacher',
  imports: [CommonModule],
  templateUrl: './teacher.html',
  styleUrl: './teacher.css',
  encapsulation: ViewEncapsulation.None,
})
export class Teacher implements OnInit {

  constructor(
    private router: Router,
    private api: ApiService,
    private auth: AuthService
  ) {}

  // ── Teacher data ──────────────────────────────────────────────
  teacher: TeacherProfile = {
    name: 'Mohamed Salah',
    email: 'mohamed.salah@minassa.tn',
    initials: 'MS',
  };

  // ── Dashboard stats ───────────────────────────────────────────
  stats: Stats = { courses: 0, videos: 0, lives: 0, students: 0, engage: 0 };

  private targets: Stats = { courses: 12, videos: 34, lives: 8, students: 247, engage: 87 };

  done: Record<string, boolean> = {
    upload: false, live: false, students: false, engage: false,
  };

  bumping: Record<string, boolean> = {
    courses: false, videos: false, lives: false, students: false, engage: false,
  };

  toastVisible = false;
  toastMsg = '';

  // ─────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.loadDashboard();
  }

  private loadDashboard(): void {
    this.api.getTeacherDashboard().subscribe({
      next: (data) => {
        // Populate teacher profile from backend
        if (data.teacher) {
          this.teacher = data.teacher;
        }
        // Use real stats from backend as targets
        if (data.stats) {
          this.targets = { ...this.targets, ...data.stats };
        }
        this.animateStats();
      },
      error: () => {
        // Backend not reachable — fall back to local demo data
        this.animateStats();
      }
    });
  }

  // ── Animate stat counters on load ────────────────────────────
  private animateStats(): void {
    const duration = 1400;
    const steps = 60;
    const interval = duration / steps;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      const ease = 1 - Math.pow(1 - progress, 3);

      this.stats.courses  = Math.round(ease * this.targets.courses);
      this.stats.videos   = Math.round(ease * this.targets.videos);
      this.stats.lives    = Math.round(ease * this.targets.lives);
      this.stats.students = Math.round(ease * this.targets.students);
      this.stats.engage   = Math.round(ease * this.targets.engage);

      if (step >= steps) {
        clearInterval(timer);
        this.stats = { ...this.targets };
      }
    }, interval);
  }

  // ── Action: Upload course / video ─────────────────────────────
  uploadCourse(): void {
    if (this.done['upload']) return;
    this.done['upload'] = true;

    this.api.uploadCourse().subscribe({
      next: (data) => {
        if (data.stats) {
          this.targets = { ...this.targets, ...data.stats };
        } else {
          this.targets.courses++;
          this.targets.videos++;
        }
        this.bumpStat('courses');
        this.bumpStat('videos');
      },
      error: () => {
        this.targets.courses++;
        this.targets.videos++;
        this.bumpStat('courses');
        this.bumpStat('videos');
      }
    });

    this.showToast('✅ Cours & vidéo publiés avec succès !');
  }

  // ── Action: Start live ────────────────────────────────────────
  startLive(): void {
    if (this.done['live']) return;
    this.done['live'] = true;

    this.api.startLiveSession().subscribe({
      next: (data) => {
        if (data.stats) this.targets = { ...this.targets, ...data.stats };
        else this.targets.lives++;
        this.bumpStat('lives');
      },
      error: () => {
        this.targets.lives++;
        this.bumpStat('lives');
      }
    });

    this.showToast('📡 Redirection vers la session live…');
    setTimeout(() => this.router.navigate(['/live']), 800);
  }

  // ── Action: Manage students ───────────────────────────────────
  manageStudents(): void {
    this.done['students'] = true;
    this.showToast('👥 Gestion des étudiants ouverte.');
  }

  // ── Action: Track engagement ──────────────────────────────────
  trackEngage(): void {
    this.done['engage'] = true;
    this.showToast('📊 Analyse d\'engagement chargée.');
  }

  // ── Logout ────────────────────────────────────────────────────
  logout(): void {
    this.auth.logout();
  }

  // ── Helpers ───────────────────────────────────────────────────
  private bumpStat(key: keyof Stats): void {
    (this.stats as any)[key] = (this.targets as any)[key];
    this.bumping[key] = true;
    setTimeout(() => (this.bumping[key] = false), 500);
  }

  private showToast(msg: string): void {
    this.toastMsg = msg;
    this.toastVisible = true;
    setTimeout(() => (this.toastVisible = false), 2800);
  }
}