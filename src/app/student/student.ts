import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
  imports: [CommonModule, FormsModule],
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
    course: false, live: false, video: false, cert: false, test: false, certif: false, profiles: false
  };

  bumping: Record<string, boolean> = {
    courses: false, live: false, videos: false, hours: false, certs: false,
  };

  toastMsg = '';
  toastVisible = false;
  private toastTimer: any;

  // ── LEVELS SYSTEM ──
  LEVELS = [
    { name: "Débutant", min: 0, icon: "🌱", color: "#6b7280" },
    { name: "Apprenti", min: 10, icon: "📗", color: "#16a34a" },
    { name: "Initié", min: 25, icon: "📚", color: "#0d9488" },
    { name: "Intermédiaire", min: 45, icon: "📙", color: "#ca8a04" },
    { name: "Compétent", min: 70, icon: "🎯", color: "#059669" },
    { name: "Confirmé", min: 100, icon: "📘", color: "#2563eb" },
    { name: "Avancé", min: 135, icon: "🛡️", color: "#7c3aed" },
    { name: "Expert", min: 175, icon: "🔥", color: "#db2777" },
    { name: "Senior", min: 220, icon: "💎", color: "#0891b2" },
    { name: "Spécialiste", min: 270, icon: "⚡", color: "#c87820" },
    { name: "Maître", min: 330, icon: "⭐", color: "#7a1019" },
    { name: "Grand Maître", min: 400, icon: "🏆", color: "#92400e" },
    { name: "Élite", min: 480, icon: "👑", color: "#5C0D13" },
    { name: "Légende Minassa", min: 600, icon: "🌌", color: "#1e1b4b" }
  ];

  xp = 0;

  // Modals state
  showTestModal = false;
  showCertifModal = false;
  showProfilesModal = false;
  showCertsModal = false;
  showChatModal = false;
  showCoursesModal = false;
  showVideosModal = false;

  // Enrollment Password prompt state
  activeCourseForEnrollment: any = null;
  enrollmentPassword = '';
  showEnrollmentPasswordModal = false;

  // Active video player state
  showPlayerModal = false;
  activeVideoForPlayer: any = null;

  // Active viewing course (after unlocking/opening)
  openedCourse: any = null;
  showOpenedCourseModal = false;

  // Interactive Courses Data (loaded dynamically)
  coursesList: any[] = [];

  // Interactive Videos Data
  videosList = [
    { id: 'vid-101', title: 'Introduction à HTML & CSS', duration: '45 min', subject: 'Développement Web', viewed: false },
    { id: 'vid-102', title: 'Les bases de JavaScript', duration: '1h 15 min', subject: 'Développement Web', viewed: false },
    { id: 'vid-201', title: 'Comprendre la relativité générale', duration: '50 min', subject: 'Physique', viewed: false },
    { id: 'vid-301', title: 'SEO et Référencement Naturel', duration: '30 min', subject: 'Marketing', viewed: false }
  ];

  // Test MCQ Data
  testQuestions = [
    {
      q: "Quel mot-clé déclare une variable dont la valeur ne change pas ?",
      options: ["const", "let", "var"],
      answer: 0
    },
    {
      q: "Quelle méthode ajoute un élément à la fin d'un tableau ?",
      options: ["push", "pop", "shift"],
      answer: 0
    },
    {
      q: "Quel opérateur compare à la fois la valeur et le type ?",
      options: ["===", "==", "="],
      answer: 0
    }
  ];
  testAnswers: number[] = [];
  testResult = '';
  testSubmitted = false;

  // Certification MCQ Data
  certQuestions: any[] = [];
  certAnswers: number[] = [];
  certResult = '';
  certScore = 0;
  certSubmitted = false;
  latestCertCode = '';

  // New variables for Advanced Certifications and Profile Details
  availableCertifications: any[] = [];
  selectedCertificationToTake: any = null;
  selectedProfileDetail: any = null;
  showProfileDetailModal = false;
  profileDetailCourses: any[] = [];
  showSelectedCertModal = false;
  selectedCert: any = null;

  // Profiles List (loaded dynamically)
  profiles: any[] = [];

  // Certificates list
  earnedCerts: any[] = [];

  // Chat window state
  activeChatUser: any = null;
  directMessages: any[] = [];
  directMsgInput = '';

  ngOnInit(): void {
    const user = this.auth.getUser();
    if (user) {
      this.student = {
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        initials: `${user.firstName[0] || ''}${user.lastName[0] || ''}`.toUpperCase(),
      };
    }

    // Initialize shared courses list if empty
    const storedCourses = localStorage.getItem('minassa_shared_courses');
    if (!storedCourses) {
      const defaultCourses = [
        { id: 'web-101', title: 'Algorithmique & Programmation', subject: 'Informatique', teacher: 'Mohamed Salah', hours: 4, password: '', fileUrl: 'algo_init.pdf' },
        { id: 'web-102', title: 'Développement Web (HTML, CSS, JS)', subject: 'Développement Web', teacher: 'Mohamed Salah', hours: 6, password: '123', fileUrl: 'web_dev_complet.pdf' },
        { id: 'phys-201', title: 'Introduction à la Physique Quantique', subject: 'Physique', teacher: 'Amira Ben Ali', hours: 8, password: 'quant', fileUrl: 'intro_physique_quantique.pdf' }
      ];
      localStorage.setItem('minassa_shared_courses', JSON.stringify(defaultCourses));
    }

    this.loadDashboard();
    this.loadXp();
    this.loadCerts();
    this.loadAvailableCertifications();
    this.loadJoinedCourses();
    this.loadViewedVideos();
    this.loadProfiles();

    // Listen for storage events from other tabs to make it real-time multi-user!
    window.addEventListener('storage', (event) => {
      if (event.key === 'minassa_shared_courses') {
        this.loadJoinedCourses();
      }
      if (event.key === `minassa_student_xp_${this.student.email}` || event.key === 'minassa_student_xp') {
        this.loadXp();
        this.loadProfiles();
      }
      if (event.key === 'minassa_users_db' || event.key?.startsWith('minassa_student_xp_')) {
        this.loadProfiles();
      }
      if (event.key === 'minassa_messages') {
        if (this.showChatModal && this.activeChatUser) {
          const stored = localStorage.getItem('minassa_messages');
          let allMsgs: any[] = [];
          if (stored) {
            try { allMsgs = JSON.parse(stored); } catch { allMsgs = []; }
          }
          this.directMessages = allMsgs.filter(m =>
            (m.from === 'Vous' && m.to === this.activeChatUser.name) ||
            (m.from === this.activeChatUser.name && m.to === 'Vous') ||
            (m.from === this.student.name && m.to === this.activeChatUser.name) ||
            (m.from === this.activeChatUser.name && m.to === this.student.name)
          );
        }
      }
      if (event.key === 'minassa_created_certifications') {
        this.loadAvailableCertifications();
      }
    });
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

  // ── XP Helpers ──
  private loadXp(): void {
    if (this.student && this.student.email) {
      const key = `minassa_student_xp_${this.student.email}`;
      const storedEmailXp = localStorage.getItem(key);
      if (storedEmailXp) {
        this.xp = parseInt(storedEmailXp, 10);
        return;
      }
    }
    const stored = localStorage.getItem('minassa_student_xp');
    this.xp = stored ? parseInt(stored, 10) : 0;
  }

  addXp(amount: number): void {
    this.xp += amount;
    localStorage.setItem('minassa_student_xp', String(this.xp));
    if (this.student && this.student.email) {
      localStorage.setItem(`minassa_student_xp_${this.student.email}`, String(this.xp));
    }
    this.showToast(`✨ +${amount} XP gagnés !`);
  }

  getLevel() {
    let lv = this.LEVELS[0];
    for (const l of this.LEVELS) {
      if (this.xp >= l.min) {
        lv = l;
      } else {
        break;
      }
    }
    const idx = this.LEVELS.indexOf(lv);
    const next = this.LEVELS[idx + 1];
    const pct = next ? Math.round(((this.xp - lv.min) / (next.min - lv.min)) * 100) : 100;
    return { ...lv, pct, next: next ? next.name : null };
  }

  // ── Certificates Helpers ──
  private loadCerts(): void {
    const key = this.student && this.student.email ? `minassa_student_certs_${this.student.email}` : 'minassa_student_certs';
    const stored = localStorage.getItem(key);
    if (stored) {
      try {
        this.earnedCerts = JSON.parse(stored);
        this.stats.certs = this.earnedCerts.length;
      } catch {
        this.earnedCerts = [];
      }
    } else {
      this.earnedCerts = [];
    }
  }

  saveCertificate(title: string, teacherName: string, score: number): void {
    const code = 'CERT-' + Math.floor(100000 + Math.random() * 900000);
    this.latestCertCode = code;
    const cert = {
      id: code,
      title: title,
      teacher: teacherName,
      score: score,
      date: new Date().toLocaleDateString('fr-FR')
    };
    this.earnedCerts.push(cert);
    const key = this.student && this.student.email ? `minassa_student_certs_${this.student.email}` : 'minassa_student_certs';
    localStorage.setItem(key, JSON.stringify(this.earnedCerts));
    this.stats.certs = this.earnedCerts.length;
    this.triggerBump('certs');
  }

  loadAvailableCertifications(): void {
    let list: any[] = [];
    const stored = localStorage.getItem('minassa_created_certifications');
    if (stored) {
      try { list = JSON.parse(stored); } catch { list = []; }
    }
    
    // If no certifications exist, add a default one
    if (list.length === 0) {
      list = [
        {
          id: 'CERT-DEFAULT',
          title: 'Certification en Développement Web Fondations',
          teacher: 'Mohamed Salah',
          date: '15/05/2026',
          questions: [
            {
              q: "Quelle est la sortie de 'typeof null' en JavaScript ?",
              options: ["object", "null", "undefined"],
              answer: 0
            },
            {
              q: "Quel hook React gère les effets secondaires ?",
              options: ["useEffect", "useState", "useRef"],
              answer: 0
            },
            {
              q: "Comment centre-t-on un élément en Flexbox ?",
              options: ["justify-content: center; align-items: center;", "text-align: center;", "margin: auto 0;"],
              answer: 0
            },
            {
              q: "Quelle directive Angular affiche conditionnellement un élément ?",
              options: ["*ngIf", "*ngFor", "*ngSwitch"],
              answer: 0
            },
            {
              q: "Quel protocole est sécurisé pour transférer des données ?",
              options: ["HTTPS", "HTTP", "FTP"],
              answer: 0
            }
          ]
        }
      ];
      localStorage.setItem('minassa_created_certifications', JSON.stringify(list));
    }
    this.availableCertifications = list;
  }

  exitTestActive(): void {
    if (this.selectedCertificationToTake && !this.certSubmitted) {
      // Deduct 30 XP
      this.xp = Math.max(0, this.xp - 30);
      if (this.student && this.student.email) {
        localStorage.setItem(`minassa_student_xp_${this.student.email}`, String(this.xp));
      }
      this.showToast('🚨 Sortie non autorisée ! Vous avez été pénalisé de 30 XP.');
      
      // Update levels view
      this.loadProfiles();
      
      // Close
      this.selectedCertificationToTake = null;
      this.showCertifModal = false;
    }
  }

  regenerateCertificationQuestions(cert: any): void {
    const pool = [
      { q: "Que signifie DOM en développement web ?", options: ["Document Object Model", "Data Object Management", "Document Oriented Media"], answer: 0 },
      { q: "Quelle méthode JS convertit un objet JSON en chaîne de caractères ?", options: ["JSON.stringify()", "JSON.parse()", "Object.toString()"], answer: 0 },
      { q: "Quel sélecteur CSS cible tous les éléments d'une page ?", options: ["*", "#all", ".global"], answer: 0 },
      { q: "Quel mot-clé déclare une variable à portée de bloc en JS ?", options: ["let", "var", "const"], answer: 0 },
      { q: "Quel framework utilise le concept de Virtual DOM ?", options: ["React", "Angular", "Svelte"], answer: 0 }
    ];
    
    cert.questions = pool;
    
    // Save to localStorage
    let list = [];
    const stored = localStorage.getItem('minassa_created_certifications');
    if (stored) {
      try { list = JSON.parse(stored); } catch { list = []; }
    }
    const idx = list.findIndex((c: any) => c.title === cert.title);
    if (idx !== -1) {
      list[idx].questions = pool;
      localStorage.setItem('minassa_created_certifications', JSON.stringify(list));
    }
    
    this.loadAvailableCertifications();
  }

  downloadCertFile(cert: any): void {
    const teacherName = cert.teacher || 'Mohamed Salah';
    const scoreVal = cert.score || 15;
    const textContent = `
============================================================
                    MINASSA ACADEMY
               CERTIFICAT DE REUSSITE
============================================================

Ce document certifie officiellement que :

                 ${this.student.name.toUpperCase()}

a complété avec succès et brio la certification :

         "${cert.title}"

Signé par le professeur : ${teacherName}

Score obtenu : ${scoreVal}/20
Date d'obtention : ${cert.date}
Identifiant de validation unique : ${cert.id}

============================================================
               FELICITATIONS DE L'EQUIPE MINASSA
============================================================
`.trim();

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `minassa_certificat_${cert.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    this.showToast('📥 Certificat téléchargé avec succès sur votre appareil !');
  }

  downloadVideoFile(video: any): void {
    this.showToast(`📥 Téléchargement de la vidéo ${video.title} démarré...`);
    const fileContent = `Vidéo de Cours Minassa E-Learning\nTitre : ${video.title}\nMatière : ${video.subject}\nEnseignant : ${video.teacher || 'Mohamed Salah'}\nDurée : ${video.hours || '2'}h\n\nCeci est le fichier vidéo d'apprentissage officiel.`;
    const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${video.title.toLowerCase().replace(/\s+/g, '_')}_cours.mp4`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    this.showToast('📥 Leçon vidéo téléchargée avec succès sur votre appareil !');
  }

  viewProfile(profile: any): void {
    this.selectedProfileDetail = profile;
    this.showProfileDetailModal = true;
    
    // Filter courses created by this user
    if (profile.role === 'teacher') {
      this.profileDetailCourses = this.coursesList.filter(c => c.teacher === profile.name);
    } else {
      this.profileDetailCourses = [];
    }
  }

  openSelectedCert(cert: any): void {
    this.selectedCert = cert;
    this.showSelectedCertModal = true;
  }

  closeSelectedCert(): void {
    this.selectedCert = null;
    this.showSelectedCertModal = false;
  }

  // ── Actions ──────────────────────────────────────────────

  loadJoinedCourses(): void {
    let courses = [];
    const storedCourses = localStorage.getItem('minassa_shared_courses');
    if (storedCourses) {
      try { courses = JSON.parse(storedCourses); } catch { courses = []; }
    } else {
      courses = [
        { id: 'web-101', title: 'Algorithmique & Programmation', subject: 'Informatique', teacher: 'Mohamed Salah', hours: 4, password: '', fileUrl: 'algo_init.pdf' },
        { id: 'web-102', title: 'Développement Web (HTML, CSS, JS)', subject: 'Développement Web', teacher: 'Mohamed Salah', hours: 6, password: '123', fileUrl: 'web_dev_complet.pdf' },
        { id: 'phys-201', title: 'Introduction à la Physique Quantique', subject: 'Physique', teacher: 'Amira Ben Ali', hours: 8, password: 'quant', fileUrl: 'intro_physique_quantique.pdf' },
        { id: 'vid-101', title: 'Cours Pratique: Angular & TailwindCSS (Vidéo)', subject: 'Développement Web', teacher: 'Mohamed Salah', hours: 3, password: 'ang', fileUrl: 'angular_tailwind.mp4' },
        { id: 'vid-102', title: 'Atelier JavaScript Avancé (Asynchrone)', subject: 'Développement Web', teacher: 'Mohamed Salah', hours: 2, password: '', fileUrl: 'javascript_async.mp4' }
      ];
    }

    // Reverse to show the latest added course at the beginning of the list
    courses.reverse();

    const key = this.student && this.student.email ? `minassa_joined_courses_${this.student.email}` : 'minassa_joined_courses';
    const storedJoined = localStorage.getItem(key);
    let joinedIds: string[] = [];
    if (storedJoined) {
      try { joinedIds = JSON.parse(storedJoined); } catch { joinedIds = []; }
    }

    courses.forEach((c: any) => {
      c.joined = joinedIds.includes(c.id);
    });

    this.coursesList = courses;
    this.stats.courses = this.coursesList.filter(c => c.joined).length;
    if (this.stats.courses > 0) {
      this.done['course'] = true;
    }
  }

  loadViewedVideos(): void {
    const stored = localStorage.getItem('minassa_viewed_videos');
    if (stored) {
      try {
        const ids: string[] = JSON.parse(stored);
        this.videosList.forEach(v => {
          if (ids.includes(v.id)) {
            v.viewed = true;
          }
        });
        this.stats.videos = this.videosList.filter(v => v.viewed).length;
        if (this.stats.videos > 0) {
          this.done['video'] = true;
        }
      } catch {}
    }
  }

  joinCourse(): void {
    this.loadJoinedCourses();
    this.showCoursesModal = true;
  }

  enrollInCourse(course: any): void {
    if (course.joined) return;
    if (course.password) {
      this.activeCourseForEnrollment = course;
      this.enrollmentPassword = '';
      this.showEnrollmentPasswordModal = true;
    } else {
      this.completeEnrollment(course);
    }
  }

  completeEnrollment(course: any): void {
    course.joined = true;
    const joinedIds = this.coursesList.filter(c => c.joined).map(c => c.id);
    const key = this.student && this.student.email ? `minassa_joined_courses_${this.student.email}` : 'minassa_joined_courses';
    localStorage.setItem(key, JSON.stringify(joinedIds));
    this.stats.courses = this.coursesList.filter(c => c.joined).length;
    this.stats.hours = parseFloat((this.stats.hours + course.hours).toFixed(1));
    if (this.student && this.student.email) {
      localStorage.setItem(`minassa_student_hours_${this.student.email}`, String(this.stats.hours));
    }
    this.done['course'] = true;
    this.triggerBump('courses');
    this.triggerBump('hours');
    this.addXp(10);
    this.showToast(`📚 Inscription réussie : ${course.title} !`);
  }

  submitEnrollmentPassword(): void {
    if (!this.activeCourseForEnrollment) return;
    if (this.enrollmentPassword.trim() === this.activeCourseForEnrollment.password) {
      this.completeEnrollment(this.activeCourseForEnrollment);
      this.showEnrollmentPasswordModal = false;
      this.activeCourseForEnrollment = null;
      this.showToast('🔓 Mot de passe correct ! Inscription validée.');
    } else {
      this.showToast('⚠️ Mot de passe d\'inscription incorrect.');
    }
  }

  openCourse(course: any): void {
    if (course.fileUrl && course.fileUrl.endsWith('.mp4')) {
      this.activeVideoForPlayer = course;
      this.showPlayerModal = true;
    } else {
      this.openedCourse = course;
      this.showOpenedCourseModal = true;
    }
  }

  downloadCourseFile(course: any): void {
    this.showToast(`📥 Téléchargement de ${course.fileUrl} démarré...`);
    const fileContent = `Cours Minassa E-Learning\nTitre : ${course.title}\nMatière : ${course.subject}\nEnseignant : ${course.teacher}\nDurée de la formation : ${course.hours} heures\n\nContenu : Ceci est le support de cours officiel pour "${course.title}". Profitez de votre apprentissage !`;
    const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', course.fileUrl || 'cours_minassa.txt');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    this.showToast(`📥 Fichier ${course.fileUrl || 'cours_minassa.txt'} téléchargé avec succès sur votre appareil !`);
  }

  joinLive(): void {
    this.api.joinLive().subscribe({
      next: (data) => {
        if (data.stats) this.stats = { ...this.stats, ...data.stats };
        else { this.stats.live++; this.stats.hours = parseFloat((this.stats.hours + 1).toFixed(1)); }
        if (this.student && this.student.email) {
          localStorage.setItem(`minassa_student_live_${this.student.email}`, String(this.stats.live));
          localStorage.setItem(`minassa_student_hours_${this.student.email}`, String(this.stats.hours));
        }
        this.done['live'] = true;
        this.triggerBump('live');
        this.triggerBump('hours');
        this.addXp(15);
      },
      error: () => {
        this.stats.live++;
        this.stats.hours = parseFloat((this.stats.hours + 1).toFixed(1));
        if (this.student && this.student.email) {
          localStorage.setItem(`minassa_student_live_${this.student.email}`, String(this.stats.live));
          localStorage.setItem(`minassa_student_hours_${this.student.email}`, String(this.stats.hours));
        }
        this.done['live'] = true;
        this.triggerBump('live');
        this.triggerBump('hours');
        this.addXp(15);
      }
    });
    this.showToast('📡 Redirection vers le live…');
    setTimeout(() => this.router.navigate(['/live']), 800);
  }

  watchVideo(): void {
    this.showVideosModal = true;
  }

  viewVideo(video: any): void {
    this.activeVideoForPlayer = video;
    this.showPlayerModal = true;

    if (video.viewed) {
      this.showToast(`🎬 Vous regardez à nouveau : ${video.title}`);
      return;
    }
    video.viewed = true;
    const viewedIds = this.videosList.filter(v => v.viewed).map(v => v.id);
    const key = this.student && this.student.email ? `minassa_viewed_videos_${this.student.email}` : 'minassa_viewed_videos';
    localStorage.setItem(key, JSON.stringify(viewedIds));
    this.stats.videos = this.videosList.filter(v => v.viewed).length;
    const durationHours = video.duration.includes('h') ? 1.25 : 0.75;
    this.stats.hours = parseFloat((this.stats.hours + durationHours).toFixed(1));
    if (this.student && this.student.email) {
      localStorage.setItem(`minassa_student_hours_${this.student.email}`, String(this.stats.hours));
    }
    this.done['video'] = true;
    this.triggerBump('videos');
    this.triggerBump('hours');
    this.addXp(5);
    this.showToast(`🎬 Vidéo validée : ${video.title} (+5 XP)`);
  }

  getVideoUrl(video: any): string {
    if (!video) return '';
    if (video.id === 'vid-101') return 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
    if (video.id === 'vid-102') return 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4';
    if (video.id === 'vid-201') return 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4';
    return 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4';
  }

  closePlayerModal(): void {
    this.showPlayerModal = false;
    this.activeVideoForPlayer = null;
  }

  viewCerts(): void {
    this.showCertsModal = true;
  }

  // ── Test MCQ ──
  takeTest(): void {
    this.testAnswers = Array(this.testQuestions.length).fill(-1);
    this.testSubmitted = false;
    this.testResult = '';
    this.showTestModal = true;
  }

  submitTest(): void {
    if (this.testAnswers.includes(-1)) {
      this.showToast('⚠️ Veuillez répondre à toutes les questions.');
      return;
    }
    let correct = 0;
    for (let i = 0; i < this.testQuestions.length; i++) {
      if (this.testAnswers[i] === this.testQuestions[i].answer) {
        correct++;
      }
    }
    this.testSubmitted = true;
    if (correct === this.testQuestions.length) {
      this.testResult = `🎉 Score Parfait : 3/3 correct ! Vous avez validé vos connaissances. (+20 XP)`;
      this.done['test'] = true;
      this.addXp(20);
      this.stats.hours = parseFloat((this.stats.hours + 0.5).toFixed(1));
      this.triggerBump('hours');
    } else {
      this.testResult = `⚠️ Score : ${correct}/3 correct. Réessayez pour obtenir le score parfait !`;
    }
  }

  // ── Certification MCQ ──
  takeCertification(cert?: any): void {
    this.loadAvailableCertifications();
    if (!cert) {
      this.selectedCertificationToTake = null;
      this.showCertifModal = true;
      return;
    }
    this.selectedCertificationToTake = cert;
    this.certQuestions = cert.questions || [];
    this.certAnswers = Array(this.certQuestions.length).fill(-1);
    this.certSubmitted = false;
    this.certResult = '';
    this.certScore = 0;
    this.showCertifModal = true;
  }

  submitCertification(): void {
    if (!this.selectedCertificationToTake) return;
    if (this.certAnswers.includes(-1)) {
      this.showToast('⚠️ Veuillez répondre à toutes les questions.');
      return;
    }
    let correct = 0;
    for (let i = 0; i < this.certQuestions.length; i++) {
      if (this.certAnswers[i] === this.certQuestions[i].answer) {
        correct++;
      }
    }
    const score = Math.round((correct / this.certQuestions.length) * 20); // Out of 20
    this.certScore = score;
    this.certSubmitted = true;

    if (score >= 15) {
      this.certResult = `👑 Félicitations ! Vous avez réussi avec ${score}/20.`;
      this.saveCertificate(this.selectedCertificationToTake.title, this.selectedCertificationToTake.teacher || 'Mohamed Salah', score);
      this.done['certif'] = true;
      this.addXp(40);
      this.stats.hours = parseFloat((this.stats.hours + 1).toFixed(1));
      this.triggerBump('hours');
      
      // Regenerate questions for next time!
      this.regenerateCertificationQuestions(this.selectedCertificationToTake);
    } else {
      this.certResult = `❌ Échec avec ${score}/20. Vous devez obtenir au moins 15/20 pour être certifié.`;
    }
  }

  getLevelForXp(xpVal: number) {
    let lv = this.LEVELS[0];
    for (const l of this.LEVELS) {
      if (xpVal >= l.min) {
        lv = l;
      } else {
        break;
      }
    }
    return lv;
  }

  loadProfiles(): void {
    let db: any[] = [];
    const storedDb = localStorage.getItem('minassa_users_db');
    if (storedDb) {
      try { db = JSON.parse(storedDb); } catch { db = []; }
    }
    // Fallback default list if database is empty
    if (db.length === 0) {
      db = [
        { id: 't-1', firstName: 'Mohamed', lastName: 'Salah', email: 'teacher@minassa.tn', password: '123', role: 'teacher' },
        { id: 's-1', firstName: 'Youssef', lastName: 'Ammar', email: 'youssef@minassa.tn', password: '123', role: 'student' }
      ];
    }

    this.profiles = db.map(u => {
      if (u.role === 'teacher') {
        const txpKey = `minassa_teacher_xp_${u.email}`;
        const storedTxp = localStorage.getItem(txpKey);
        const txpVal = storedTxp ? parseInt(storedTxp, 10) : 100; // default to 100 if teacher
        
        let tLevel = 'Maître 🎓';
        if (txpVal >= 500) tLevel = 'Légende de l\'Éducation 👑';
        else if (txpVal >= 350) tLevel = 'Directeur de Cours 🏆';
        else if (txpVal >= 250) tLevel = 'Maître Pédagogue ⭐';
        else if (txpVal >= 180) tLevel = 'Coach Expert 🛡️';
        else if (txpVal >= 120) tLevel = 'Formateur Avancé 📘';
        else if (txpVal >= 70) tLevel = 'Instructeur Qualifié 📙';
        else if (txpVal >= 30) tLevel = 'Mentor Débutant 📗';
        else tLevel = 'Enseignant Novice 🌱';

        return {
          name: `${u.firstName} ${u.lastName}`,
          email: u.email,
          role: 'teacher',
          subject: 'Enseignant Minassa',
          level: tLevel,
          icon: '🎓'
        };
      } else {
        // Load student dynamic XP
        const xpKey = `minassa_student_xp_${u.email}`;
        const storedXp = localStorage.getItem(xpKey);
        const xpVal = storedXp ? parseInt(storedXp, 10) : 0;
        const lvl = this.getLevelForXp(xpVal);
        return {
          name: `${u.firstName} ${u.lastName}`,
          email: u.email,
          role: 'student',
          subject: 'Étudiant Minassa',
          level: lvl.name,
          icon: lvl.icon,
          xp: xpVal
        };
      }
    });
  }

  // ── Explore Profiles ──
  exploreProfiles(): void {
    this.loadProfiles();
    this.showProfilesModal = true;
    this.done['profiles'] = true;
  }

  openChat(profile: any): void {
    this.activeChatUser = profile;
    this.showChatModal = true;
    this.loadDirectMessages();
  }

  private loadDirectMessages(): void {
    const stored = localStorage.getItem('minassa_messages');
    let allMsgs: any[] = [];
    if (stored) {
      try {
        allMsgs = JSON.parse(stored);
      } catch {
        allMsgs = [];
      }
    }
    // Filter messages between current user and the active profile
    this.directMessages = allMsgs.filter(
      m => (m.from === 'Vous' && m.to === this.activeChatUser.name) ||
           (m.from === this.activeChatUser.name && m.to === 'Vous')
    );
  }

  sendDirectMsg(): void {
    if (!this.directMsgInput.trim()) return;

    const newMsg = {
      from: 'Vous',
      to: this.activeChatUser.name,
      text: this.directMsgInput.trim(),
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    };

    const stored = localStorage.getItem('minassa_messages');
    let allMsgs: any[] = [];
    if (stored) {
      try {
        allMsgs = JSON.parse(stored);
      } catch {
        allMsgs = [];
      }
    }
    allMsgs.push(newMsg);
    localStorage.setItem('minassa_messages', JSON.stringify(allMsgs));
    this.directMessages.push(newMsg);
    this.directMsgInput = '';

    // Auto simulated reply from profile
    setTimeout(() => {
      const replyMsg = {
        from: this.activeChatUser.name,
        to: 'Vous',
        text: `Salut ! Merci pour ton message. Travaillons dur ensemble sur Minassa ! 🚀`,
        time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      };
      allMsgs.push(replyMsg);
      localStorage.setItem('minassa_messages', JSON.stringify(allMsgs));
      this.directMessages.push(replyMsg);
    }, 1500);
  }

  closeModal(): void {
    if (this.showCertifModal && this.selectedCertificationToTake && !this.certSubmitted) {
      this.exitTestActive();
      return;
    }
    this.showTestModal = false;
    this.showCertifModal = false;
    this.showProfilesModal = false;
    this.showCertsModal = false;
    this.showChatModal = false;
    this.showCoursesModal = false;
    this.showVideosModal = false;
    this.showEnrollmentPasswordModal = false;
    this.showOpenedCourseModal = false;
    this.showProfileDetailModal = false;
    this.selectedProfileDetail = null;
    this.activeCourseForEnrollment = null;
    this.showPlayerModal = false;
    this.activeVideoForPlayer = null;
    this.openedCourse = null;
    
    // reset selected certification once closed
    if (this.certSubmitted) {
      this.selectedCertificationToTake = null;
    }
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