import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-live',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './live.html',
  styleUrl: './live.css',
  encapsulation: ViewEncapsulation.None,
})
export class Live implements OnDestroy {

  // ── Template refs ─────────────────────────────────────────────
  @ViewChild('previewVideo') previewVideoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('liveVideo') liveVideoRef!: ElementRef<HTMLVideoElement>;

  // ── Session info ──────────────────────────────────────────────
  sessionTitle = '';
  sessionSubject = '';

  // ── UI states ─────────────────────────────────────────────────
  cameraReady = false;
  isLive = false;
  isEnded = false;
  micOn = true;
  camOn = true;
  controlsHidden = false;

  // ── Live stats ────────────────────────────────────────────────
  viewerCount = 0;
  peakViewers = 0;
  elapsed = 0;   // seconds

  // ── Toast ─────────────────────────────────────────────────────
  toastVisible = false;
  toastMsg = '';

  // ── Internals ─────────────────────────────────────────────────
  private stream: MediaStream | null = null;
  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private viewerInterval: ReturnType<typeof setInterval> | null = null;
  private controlsTimeout: ReturnType<typeof setTimeout> | null = null;

  // ─────────────────────────────────────────────────────────────
  // CAMERA PREVIEW (before going live)
  // ─────────────────────────────────────────────────────────────

  async testCamera(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });

      // Small delay so Angular renders the <video> before we attach
      setTimeout(() => {
        const vid = this.previewVideoRef?.nativeElement;
        if (vid) {
          vid.srcObject = this.stream;
        }
        this.cameraReady = true;
        this.showToast('🎥 Caméra activée avec succès !');
      }, 50);

    } catch (err: any) {
      const msg = err?.name === 'NotAllowedError'
        ? '⛔ Accès caméra refusé. Vérifiez les permissions.'
        : '❌ Impossible d\'accéder à la caméra.';
      this.showToast(msg);
    }
  }

  stopCamera(): void {
    this.stopStream();
    this.cameraReady = false;
    this.showToast('📷 Aperçu caméra arrêté.');
  }

  // ─────────────────────────────────────────────────────────────
  // START LIVE
  // ─────────────────────────────────────────────────────────────

  async startLive(): Promise<void> {
    if (!this.sessionTitle.trim()) return;

    // Get stream if not already open from preview
    if (!this.stream) {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: true,
        });
      } catch {
        this.showToast('⛔ Accès caméra refusé. Impossible de démarrer.');
        return;
      }
    }

    this.isLive = true;
    this.isEnded = false;
    this.cameraReady = false;
    this.elapsed = 0;
    this.viewerCount = 0;
    this.micOn = true;
    this.camOn = true;

    // Attach stream to live <video> (needs one tick for *ngIf to render)
    setTimeout(() => {
      const vid = this.liveVideoRef?.nativeElement;
      if (vid) {
        vid.srcObject = this.stream;
      }
    }, 50);

    this.startTimer();
    this.simulateViewers();
    this.showToast('📡 Vous êtes EN DIRECT !');
  }

  // ─────────────────────────────────────────────────────────────
  // CONTROLS
  // ─────────────────────────────────────────────────────────────

  toggleMic(): void {
    this.micOn = !this.micOn;
    this.stream?.getAudioTracks().forEach(t => (t.enabled = this.micOn));
    this.showToast(this.micOn ? '🎤 Micro activé' : '🔇 Micro coupé');
  }

  toggleCam(): void {
    this.camOn = !this.camOn;
    this.stream?.getVideoTracks().forEach(t => (t.enabled = this.camOn));
    this.showToast(this.camOn ? '📹 Caméra activée' : '📷 Caméra éteinte');
  }

  toggleFullscreen(): void {
    const el = this.liveVideoRef?.nativeElement;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }

  showControls(): void {
    this.controlsHidden = false;
    if (this.controlsTimeout) clearTimeout(this.controlsTimeout);
    this.controlsTimeout = setTimeout(() => (this.controlsHidden = true), 3000);
  }

  // ─────────────────────────────────────────────────────────────
  // END LIVE
  // ─────────────────────────────────────────────────────────────

  endLive(): void {
    this.peakViewers = Math.max(this.peakViewers, this.viewerCount);
    this.stopAllIntervals();
    this.stopStream();

    this.isLive = false;
    this.isEnded = true;

    this.showToast('⏹ Session live terminée.');
  }

  resetLive(): void {
    this.isEnded = false;
    this.sessionTitle = '';
    this.sessionSubject = '';
    this.elapsed = 0;
    this.viewerCount = 0;
    this.peakViewers = 0;
  }

  // ─────────────────────────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────────────────────────

  /** Format seconds as MM:SS */
  formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  private startTimer(): void {
    this.timerInterval = setInterval(() => this.elapsed++, 1000);
  }

  /** Simulates viewer count fluctuating (replace with real socket logic) */
  private simulateViewers(): void {
    this.viewerInterval = setInterval(() => {
      const delta = Math.floor(Math.random() * 5) - 1; // -1 to +3
      this.viewerCount = Math.max(0, this.viewerCount + delta);
      if (this.viewerCount > this.peakViewers) {
        this.peakViewers = this.viewerCount;
      }
    }, 3000);
  }

  private stopAllIntervals(): void {
    if (this.timerInterval) clearInterval(this.timerInterval);
    if (this.viewerInterval) clearInterval(this.viewerInterval);
    if (this.controlsTimeout) clearTimeout(this.controlsTimeout);
  }

  private stopStream(): void {
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = null;
  }

  private showToast(msg: string): void {
    this.toastMsg = msg;
    this.toastVisible = true;
    setTimeout(() => (this.toastVisible = false), 2800);
  }

  // ─────────────────────────────────────────────────────────────
  ngOnDestroy(): void {
    this.stopAllIntervals();
    this.stopStream();
  }
}