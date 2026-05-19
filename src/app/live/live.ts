import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-live',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './live.html',
  styleUrl: './live.css',
  encapsulation: ViewEncapsulation.None,
})
export class Live implements OnInit, OnDestroy {

  // ── Template refs ─────────────────────────────────────────────
  @ViewChild('previewVideo') previewVideoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('liveVideo') liveVideoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('teacherVideo') teacherVideoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('studentVideo') studentVideoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('chatContainer') chatContainerRef!: ElementRef<HTMLDivElement>;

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

  // ── Multi-role & Live Chat ───────────────────────────────────
  role: 'student' | 'teacher' = 'student';
  currentUserName = '';
  joinedLive: any | null = null;
  liveChat: Array<{ from: string; text: string; role: string; time?: string }> = [];
  chatMsgInput = '';
  availableLives: Array<{ id: string; title: string; teacher: string; viewers: number; isMain?: boolean }> = [];
  liveActive = false;

  // ── Raised hands & Hand acceptance (lever la main) ────────────
  raisedHands: Array<{ email: string; name: string }> = [];
  acceptedStudent: { email: string; name: string } | null = null;
  myHandRaised = false;
  studentStream: MediaStream | null = null;

  // ── Screen Recording ──
  mediaRecorder: any | null = null;
  recordedChunks: Blob[] = [];
  isRecording = false;

  // ── Internals ─────────────────────────────────────────────────
  private stream: MediaStream | null = null;
  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private viewerInterval: ReturnType<typeof setInterval> | null = null;
  private controlsTimeout: ReturnType<typeof setTimeout> | null = null;
  private pollInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.role = (this.auth.getRole() as 'student' | 'teacher') || 'student';
    const user = this.auth.getUser();
    if (user) {
      this.currentUserName = `${user.firstName} ${user.lastName}`;
    } else {
      this.currentUserName = this.role === 'teacher' ? 'Mohamed Salah' : 'Youssef Ammar';
    }

    this.loadSharedState();

    window.addEventListener('storage', this.onStorageChange);

    this.pollInterval = setInterval(() => {
      this.loadSharedState();
    }, 1000);
  }

  private onStorageChange = (event: StorageEvent): void => {
    if (event.key?.startsWith('minassa_live_')) {
      this.loadSharedState();
    }
  };

  loadSharedState(): void {
    const active = localStorage.getItem('minassa_live_active') === 'true';
    this.liveActive = active;
    
    const title = localStorage.getItem('minassa_live_title') || 'Cours de Mathématiques';
    const subject = localStorage.getItem('minassa_live_subject') || 'Développement Web';
    const viewers = Number(localStorage.getItem('minassa_live_viewers')) || 12;

    this.availableLives = [];
    if (active) {
      this.availableLives.push({
        id: 'main',
        title: title,
        teacher: 'Mohamed Salah',
        viewers: viewers,
        isMain: true
      });
    }
    
    // Demo/Upcoming lives
    this.availableLives.push({ id: 'demo1', title: 'Cours de Physique – Optique', teacher: 'Amira Ben Ali', viewers: 7 });
    this.availableLives.push({ id: 'demo2', title: 'Anglais avancé – Expression orale', teacher: 'Kamel Trabelsi', viewers: 23 });

    // Load chat messages
    const chatStr = localStorage.getItem('minassa_live_chat');
    if (chatStr) {
      try {
        this.liveChat = JSON.parse(chatStr);
      } catch {
        this.liveChat = [];
      }
    } else {
      this.liveChat = [
        { from: 'Système', text: 'Bienvenue dans la session live !', time: 'maintenant', role: 'system' }
      ];
      localStorage.setItem('minassa_live_chat', JSON.stringify(this.liveChat));
    }

    // Load raised hands & accepted student details
    const handsStr = localStorage.getItem('minassa_live_raised_hands');
    if (handsStr) {
      try { this.raisedHands = JSON.parse(handsStr); } catch { this.raisedHands = []; }
    } else {
      this.raisedHands = [];
    }

    const acceptedStr = localStorage.getItem('minassa_live_accepted_student');
    if (acceptedStr) {
      try { this.acceptedStudent = JSON.parse(acceptedStr); } catch { this.acceptedStudent = null; }
    } else {
      this.acceptedStudent = null;
    }

    const user = this.auth.getUser();
    if (user) {
      this.myHandRaised = this.raisedHands.some(s => s.email === user.email);
    }

    // Connect / Disconnect student stream (if is live)
    if (this.isLive) {
      if (this.role === 'student') {
        const userEmail = user?.email || '';
        if (this.acceptedStudent && this.acceptedStudent.email === userEmail) {
          if (!this.studentStream) {
            navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then(str => {
              this.studentStream = str;
              setTimeout(() => {
                const vid = this.studentVideoRef?.nativeElement;
                if (vid) {
                  vid.srcObject = str;
                  vid.play().catch(e => console.error('Error playing my video stream:', e));
                }
              }, 100);
            }).catch(err => {
              console.warn('Could not access student camera:', err);
            });
          }
        } else {
          if (this.studentStream) {
            this.studentStream.getTracks().forEach(t => t.stop());
            this.studentStream = null;
          }
        }
      } else if (this.role === 'teacher') {
        if (this.acceptedStudent) {
          setTimeout(() => {
            const vid = this.studentVideoRef?.nativeElement;
            if (vid && (!vid.src || vid.srcObject)) {
              vid.srcObject = null;
              vid.src = 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4';
              vid.loop = true;
              vid.muted = true;
              vid.play().catch(e => console.error('Error playing student loop video:', e));
            }
          }, 100);
        }
      }
    }
  }

  // ─────────────────────────────────────────────────────────────
  // CAMERA PREVIEW (before going live)
  // ─────────────────────────────────────────────────────────────

  async testCamera(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      // Small delay so Angular renders the <video> before we attach
      setTimeout(() => {
        const vid = this.previewVideoRef?.nativeElement;
        if (vid) {
          vid.srcObject = this.stream;
          vid.play().catch(e => console.error('Error playing preview:', e));
        }
        this.cameraReady = true;
        this.showToast('🎥 Caméra activée avec succès !');
      }, 50);

    } catch (err: any) {
      this.showToast('❌ Impossible d\'accéder à la caméra.');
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
          video: true,
          audio: true,
        });
      } catch {
        this.showToast('⛔ Accès caméra/micro refusé ou indisponible.');
        return;
      }
    }

    this.isLive = true;
    this.isEnded = false;
    this.cameraReady = false;
    this.elapsed = 0;
    this.viewerCount = 12;
    this.micOn = true;
    this.camOn = true;

    localStorage.setItem('minassa_live_active', 'true');
    localStorage.setItem('minassa_live_title', this.sessionTitle);
    localStorage.setItem('minassa_live_subject', this.sessionSubject);
    localStorage.setItem('minassa_live_viewers', String(this.viewerCount));

    const initialChat = [
      { from: 'Système', text: 'Bienvenue dans la session live !', time: 'maintenant', role: 'system' }
    ];
    localStorage.setItem('minassa_live_chat', JSON.stringify(initialChat));
    this.liveChat = initialChat;

    // Attach stream to live <video>
    setTimeout(() => {
      const vid = this.liveVideoRef?.nativeElement;
      if (vid) {
        vid.srcObject = this.stream;
        vid.play().catch(e => console.error('Error playing live video:', e));
      }
    }, 50);

    this.startTimer();
    this.simulateViewers();
    this.showToast('📡 Vous êtes EN DIRECT !');
  }

  // ─────────────────────────────────────────────────────────────
  // JOIN LIVE (Student)
  // ─────────────────────────────────────────────────────────────

  async joinLive(live: any): Promise<void> {
    this.joinedLive = live;
    this.isLive = true;
    this.isEnded = false;
    this.micOn = true;
    this.camOn = true;
    this.sessionTitle = live.title;
    this.sessionSubject = live.id === 'main' ? 'Développement Web' : 'Cours Général';

    // Play Teacher Loop Video on Student side
    setTimeout(() => {
      const vid = this.liveVideoRef?.nativeElement;
      if (vid) {
        vid.srcObject = null;
        vid.src = 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4';
        vid.loop = true;
        vid.muted = true;
        vid.play().catch(e => console.error('Error playing teacher loop:', e));
      }
    }, 50);

    // Reset hand raise state
    this.myHandRaised = false;

    this.showToast(`📡 Vous avez rejoint: ${live.title}`);
  }

  leaveLive(): void {
    if (this.myHandRaised) {
      this.cancelRaiseHand();
    }
    const stored = localStorage.getItem('minassa_live_accepted_student');
    if (stored) {
      try {
        const accepted = JSON.parse(stored);
        const email = this.auth.getUser()?.email || '';
        if (accepted && accepted.email === email) {
          localStorage.removeItem('minassa_live_accepted_student');
        }
      } catch {}
    }
    
    this.stopStream();
    if (this.studentStream) {
      this.studentStream.getTracks().forEach(t => t.stop());
      this.studentStream = null;
    }
    
    this.isLive = false;
    this.joinedLive = null;
    this.showToast('🚪 Vous avez quitté la session live.');
  }

  raiseHand(): void {
    const user = this.auth.getUser();
    if (!user) return;
    
    this.myHandRaised = true;
    
    let list: any[] = [];
    const stored = localStorage.getItem('minassa_live_raised_hands');
    if (stored) {
      try { list = JSON.parse(stored); } catch { list = []; }
    }
    
    const email = user.email;
    const name = `${user.firstName} ${user.lastName}`;
    if (!list.some(s => s.email === email)) {
      list.push({ email, name });
    }
    
    localStorage.setItem('minassa_live_raised_hands', JSON.stringify(list));
    localStorage.setItem('minassa_live_update_trigger', String(Date.now())); // trigger storage sync
    this.showToast('✋ Vous avez levé la main pour demander la parole.');
  }

  cancelRaiseHand(): void {
    const user = this.auth.getUser();
    if (!user) return;
    
    this.myHandRaised = false;
    
    let list: any[] = [];
    const stored = localStorage.getItem('minassa_live_raised_hands');
    if (stored) {
      try { list = JSON.parse(stored); } catch { list = []; }
    }
    
    const email = user.email;
    list = list.filter(s => s.email !== email);
    localStorage.setItem('minassa_live_raised_hands', JSON.stringify(list));
    
    // Also remove from accepted if currently accepted
    const storedAccepted = localStorage.getItem('minassa_live_accepted_student');
    if (storedAccepted) {
      try {
        const accepted = JSON.parse(storedAccepted);
        if (accepted && accepted.email === email) {
          localStorage.removeItem('minassa_live_accepted_student');
          this.acceptedStudent = null;
          if (this.studentStream) {
            this.studentStream.getTracks().forEach(t => t.stop());
            this.studentStream = null;
          }
        }
      } catch {}
    }
    
    localStorage.setItem('minassa_live_update_trigger', String(Date.now())); // trigger storage sync
    this.showToast('✋ Demande de parole annulée.');
  }

  acceptStudent(student: any): void {
    localStorage.setItem('minassa_live_accepted_student', JSON.stringify(student));
    
    // Remove from raised hands
    let list: any[] = [];
    const stored = localStorage.getItem('minassa_live_raised_hands');
    if (stored) {
      try { list = JSON.parse(stored); } catch { list = []; }
    }
    list = list.filter(s => s.email !== student.email);
    localStorage.setItem('minassa_live_raised_hands', JSON.stringify(list));
    this.raisedHands = list;
    this.acceptedStudent = student;

    // Send automatic chat notification
    this.addSystemChatMsg(`${student.name} a rejoint le direct.`);
    localStorage.setItem('minassa_live_update_trigger', String(Date.now())); // trigger storage sync
    this.showToast(`✅ ${student.name} a été autorisé à parler !`);
  }

  declineStudent(student: any): void {
    let list: any[] = [];
    const stored = localStorage.getItem('minassa_live_raised_hands');
    if (stored) {
      try { list = JSON.parse(stored); } catch { list = []; }
    }
    list = list.filter(s => s.email !== student.email);
    localStorage.setItem('minassa_live_raised_hands', JSON.stringify(list));
    this.raisedHands = list;
    localStorage.setItem('minassa_live_update_trigger', String(Date.now())); // trigger storage sync
    this.showToast(`❌ Demande de ${student.name} déclinée.`);
  }

  disconnectStudent(): void {
    if (this.acceptedStudent) {
      const name = this.acceptedStudent.name;
      localStorage.removeItem('minassa_live_accepted_student');
      this.acceptedStudent = null;
      this.addSystemChatMsg(`${name} a quitté le direct.`);
      localStorage.setItem('minassa_live_update_trigger', String(Date.now())); // trigger storage sync
      this.showToast(`🔌 ${name} déconnecté.`);
    }
  }

  private addSystemChatMsg(text: string): void {
    const chatStored = localStorage.getItem('minassa_live_chat');
    let chats: any[] = [];
    if (chatStored) {
      try { chats = JSON.parse(chatStored); } catch { chats = []; }
    }
    chats.push({
      from: 'Système',
      text: text,
      role: 'system',
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    });
    localStorage.setItem('minassa_live_chat', JSON.stringify(chats));
    this.liveChat = chats;
    setTimeout(() => this.scrollChat(), 50);
  }

  // ─────────────────────────────────────────────────────────────
  // CHAT SEND
  // ─────────────────────────────────────────────────────────────

  sendMsg(): void {
    if (!this.chatMsgInput.trim()) return;

    const senderName = this.role === 'teacher' ? `${this.currentUserName} 🧑‍🏫` : `${this.currentUserName} 👨‍🎓`;
    const newMsg = {
      from: senderName,
      text: this.chatMsgInput.trim(),
      role: this.role,
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    };

    const chatStr = localStorage.getItem('minassa_live_chat');
    let chat: any[] = [];
    if (chatStr) {
      try {
        chat = JSON.parse(chatStr);
      } catch {
        chat = [];
      }
    }
    chat.push(newMsg);
    localStorage.setItem('minassa_live_chat', JSON.stringify(chat));
    this.liveChat = chat;

    this.chatMsgInput = '';

    setTimeout(() => {
      this.scrollChat();
    }, 50);
  }

  // ─────────────────────────────────────────────────────────────
  // CONTROLS
  // ─────────────────────────────────────────────────────────────

  // ── Screen Recording Methods ──
  async startRecording(): Promise<void> {
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });

      this.recordedChunks = [];
      const options = { mimeType: 'video/webm; codecs=vp9' };
      
      let recorder: any;
      try {
        recorder = new MediaRecorder(displayStream, options);
      } catch (e) {
        recorder = new MediaRecorder(displayStream);
      }

      this.mediaRecorder = recorder;

      recorder.ondataavailable = (event: any) => {
        if (event.data && event.data.size > 0) {
          this.recordedChunks.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `minassa_live_record_${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
        }, 100);

        // Stop all tracks of screen capture
        displayStream.getTracks().forEach(t => t.stop());
        this.isRecording = false;
        this.showToast('💾 Enregistrement enregistré et téléchargé !');
      };

      // Handle direct stop of screen share from browser controls
      displayStream.getVideoTracks()[0].onended = () => {
        if (this.isRecording) {
          this.stopRecording();
        }
      };

      recorder.start();
      this.isRecording = true;
      this.showToast('🔴 Enregistrement de l\'écran démarré !');
    } catch (err) {
      console.error('Error starting screen recording:', err);
      this.showToast('⚠️ Impossible de démarrer l\'enregistrement d\'écran.');
    }
  }

  stopRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
      this.isRecording = false;
    }
  }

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
    if (this.studentStream) {
      this.studentStream.getTracks().forEach(t => t.stop());
      this.studentStream = null;
    }

    this.isLive = false;
    this.isEnded = true;

    localStorage.setItem('minassa_live_active', 'false');
    localStorage.setItem('minassa_live_viewers', '0');
    localStorage.removeItem('minassa_live_raised_hands');
    localStorage.removeItem('minassa_live_accepted_student');
    localStorage.setItem('minassa_live_update_trigger', String(Date.now())); // trigger storage sync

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

  private simulateViewers(): void {
    this.viewerInterval = setInterval(() => {
      const delta = Math.floor(Math.random() * 5) - 1; // -1 to +3
      this.viewerCount = Math.max(0, this.viewerCount + delta);
      localStorage.setItem('minassa_live_viewers', String(this.viewerCount));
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
    if (this.studentStream) {
      this.studentStream.getTracks().forEach(t => t.stop());
      this.studentStream = null;
    }
  }

  private showToast(msg: string): void {
    this.toastMsg = msg;
    this.toastVisible = true;
    setTimeout(() => (this.toastVisible = false), 2800);
  }

  private scrollChat(): void {
    const el = this.chatContainerRef?.nativeElement;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }

  ngOnDestroy(): void {
    this.stopAllIntervals();
    this.stopStream();
    window.removeEventListener('storage', this.onStorageChange);
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
  }
}