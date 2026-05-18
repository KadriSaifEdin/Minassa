import { Component, AfterViewInit, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-intro',
  standalone: true,
  imports: [RouterLink, CommonModule],
  templateUrl: './intro.html',
  styleUrl: './intro.css',
  encapsulation: ViewEncapsulation.None,
})
export class Intro implements AfterViewInit {

  toastVisible = false;
  toastMsg = '';
  private toastTimer: any;

  constructor(private router: Router) {}

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initScrollReveal();
      this.initCounters();
      this.initNavbarEffect();
    }, 100);
  }

  // ── Navigation helpers ─────────────────────────────────────────
  goToSignin(): void {
    this.router.navigate(['/signin']);
  }

  goToSignup(): void {
    this.router.navigate(['/signup']);
  }

  // ── "Set Reminder" — no page yet, show toast ──────────────────
  setReminder(): void {
    this.showToast('⏰ Rappel activé ! Vous serez notifié avant la session.');
  }

  // ── "View Profile" — no page yet, show toast ─────────────────
  viewProfile(): void {
    this.showToast('👤 Profil de l\'enseignant bientôt disponible.');
  }

  // ── Contact form submit ───────────────────────────────────────
  sendMessage(): void {
    this.showToast('✉️ Message envoyé ! Nous vous répondrons sous 24h.');
  }

  // ── Toast ─────────────────────────────────────────────────────
  showToast(msg: string): void {
    this.toastMsg = msg;
    this.toastVisible = true;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (this.toastVisible = false), 3000);
  }

  // ── Scroll reveal ─────────────────────────────────────────────
  private initScrollReveal(): void {
    const revealEls: NodeListOf<Element> =
      document.querySelectorAll('.reveal');

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry: IntersectionObserverEntry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    revealEls.forEach((el) => io.observe(el));
  }

  private animateCounter(el: HTMLElement): void {
    const target: number = parseInt(el.dataset['target'] || '0');
    const duration: number = 1800;
    const start: number = performance.now();

    const update = (now: number): void => {
      const p: number = Math.min((now - start) / duration, 1);
      const ease: number = 1 - Math.pow(1 - p, 3);

      el.textContent = Math.floor(ease * target).toLocaleString();

      if (p < 1) {
        requestAnimationFrame(update);
      } else {
        el.textContent = target.toLocaleString();
      }
    };

    requestAnimationFrame(update);
  }

  private initCounters(): void {
    const counterEls: NodeListOf<HTMLElement> =
      document.querySelectorAll('.counter');

    const cio = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry: IntersectionObserverEntry) => {
          if (entry.isIntersecting) {
            this.animateCounter(entry.target as HTMLElement);
            cio.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counterEls.forEach((el) => cio.observe(el));
  }

  private initNavbarEffect(): void {
    window.addEventListener('scroll', (): void => {
      const nb = document.querySelector('.navbar') as HTMLElement | null;

      if (!nb) return;

      nb.style.boxShadow =
        window.scrollY > 50
          ? '0 4px 24px rgba(13,27,62,0.1)'
          : 'none';
    });
  }
}