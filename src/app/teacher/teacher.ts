import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
  standalone: true,
  imports: [CommonModule, FormsModule],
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
    upload: false, live: false, students: false, engage: false, messages: false, certifs: false
  };

  bumping: Record<string, boolean> = {
    courses: false, videos: false, lives: false, students: false, engage: false,
  };

  toastVisible = false;
  toastMsg = '';

  // Modals state
  showManageStudentsModal = false;
  showProfilesModal = false;
  showEngagementModal = false;
  showMessagesModal = false;
  showCertifsModal = false;
  showChatModal = false;
  showUploadModal = false;

  // Upload variables
  newCourseTitle = '';
  newCourseSubject = '';
  newCourseHours = 2;
  newCoursePassword = '';
  newCourseFile = '';
  selectedFileName = '';

  // Custom XP input map per student email
  customXpAmounts: Record<string, number> = {};

  // ── TEACHER LEVELS SYSTEM ──
  TEACHER_LEVELS = [
    { name: "Enseignant Novice", min: 0, icon: "🌱", color: "#6b7280" },
    { name: "Mentor Débutant", min: 30, icon: "📗", color: "#16a34a" },
    { name: "Instructeur Qualifié", min: 70, icon: "📙", color: "#ca8a04" },
    { name: "Formateur Avancé", min: 120, icon: "📘", color: "#2563eb" },
    { name: "Coach Expert", min: 180, icon: "🛡️", color: "#7c3aed" },
    { name: "Maître Pédagogue", min: 250, icon: "⭐", color: "#ea580c" },
    { name: "Directeur de Cours", min: 350, icon: "🏆", color: "#92400e" },
    { name: "Légende de l'Éducation", min: 500, icon: "👑", color: "#7a1019" }
  ];

  // Student LEVELS system (for lookup)
  STUDENT_LEVELS = [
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

  // Student management list (loaded dynamically)
  studentsList: any[] = [];

  // Profiles list (loaded dynamically)
  profiles: any[] = [];

  // Certification creator variables
  newCertTitle = '';
  newCertQuestions: Array<{ q: string; options: string[]; answer: number }> = [
    { q: '', options: ['', ''], answer: 0 }
  ];
  createdCertifications: any[] = [];

  // Profiles Detail modal variables
  selectedProfileDetail: any = null;
  showProfileDetailModal = false;
  profileDetailCourses: any[] = [];

  // Chat window state
  activeChatUser: any = null;
  directMessages: any[] = [];
  directMsgInput = '';

  // ─────────────────────────────────────────────────────────────
  ngOnInit(): void {
    const user = this.auth.getUser();
    if (user) {
      this.teacher = {
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        initials: `${user.firstName[0] || ''}${user.lastName[0] || ''}`.toUpperCase(),
      };
    }
    this.loadDashboard();
    this.loadCreatedCertifications();
    this.loadXp();
    this.loadStudentsList();
    this.loadProfiles();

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

    // Listen for storage events from other tabs to make it real-time multi-user!
    window.addEventListener('storage', (event) => {
      if (event.key && (event.key.startsWith('minassa_student_xp_') || event.key === 'minassa_student_xp')) {
        this.loadStudentsList();
        this.loadProfiles();
      }
      if (event.key === 'minassa_users_db') {
        this.loadStudentsList();
        this.loadProfiles();
      }
      if (event.key === 'minassa_teacher_xp_update_trigger' || event.key === `minassa_teacher_xp_${this.teacher.email}`) {
        this.loadXp();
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
            (m.from === this.activeChatUser.name && m.to === 'Vous' ||
             m.from === this.teacher.name && m.to === this.activeChatUser.name ||
             m.from === this.activeChatUser.name && m.to === this.teacher.name)
          );
        }
      }
      if (event.key === 'minassa_shared_courses') {
        const stored = localStorage.getItem('minassa_shared_courses');
        if (stored) {
          try {
            const courses = JSON.parse(stored);
            this.targets.courses = courses.filter((c: any) => c.teacher === this.teacher.name).length;
            this.stats.courses = this.targets.courses;
          } catch {}
        }
      }
    });
  }

  private loadDashboard(): void {
    this.api.getTeacherDashboard().subscribe({
      next: (data) => {
        if (data.teacher) {
          this.teacher = data.teacher;
        }
        if (data.stats) {
          this.targets = { ...this.targets, ...data.stats };
        }
        this.animateStats();
      },
      error: () => {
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
    this.showUploadModal = true;
  }

  onFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (file) {
      this.selectedFileName = file.name;
      this.newCourseFile = file.name;
    }
  }

  submitCourseUpload(): void {
    if (!this.newCourseTitle.trim() || !this.newCourseSubject.trim()) {
      this.showToast('⚠️ Veuillez remplir le titre et le sujet.');
      return;
    }
    if (!this.newCourseFile) {
      this.showToast('⚠️ Veuillez sélectionner un fichier depuis votre appareil.');
      return;
    }

    const courseId = 'course-' + Date.now();
    const newCourse = {
      id: courseId,
      title: this.newCourseTitle.trim(),
      subject: this.newCourseSubject.trim(),
      teacher: this.teacher.name,
      hours: this.newCourseHours,
      password: this.newCoursePassword.trim(),
      fileUrl: this.newCourseFile
    };

    let courses = [];
    const stored = localStorage.getItem('minassa_shared_courses');
    if (stored) {
      try { courses = JSON.parse(stored); } catch { courses = []; }
    } else {
      courses = [
        { id: 'web-101', title: 'Algorithmique & Programmation', subject: 'Informatique', teacher: 'Mohamed Salah', hours: 4, password: '', fileUrl: 'algo_init.pdf' },
        { id: 'web-102', title: 'Développement Web (HTML, CSS, JS)', subject: 'Développement Web', teacher: 'Mohamed Salah', hours: 6, password: '123', fileUrl: 'web_dev_complet.pdf' }
      ];
    }

    courses.push(newCourse);
    localStorage.setItem('minassa_shared_courses', JSON.stringify(courses));

    // Update stats
    this.targets.courses++;
    this.addXp(20); // course published
    if (this.newCourseFile.endsWith('.mp4') || this.newCourseFile.toLowerCase().includes('video')) {
      this.targets.videos++;
      this.bumpStat('videos');
      this.addXp(15); // video published
    }
    this.bumpStat('courses');

    this.done['upload'] = true;
    this.showToast(`✅ Cours "${newCourse.title}" publié avec succès !`);

    // Reset inputs
    this.newCourseTitle = '';
    this.newCourseSubject = '';
    this.newCourseHours = 2;
    this.newCoursePassword = '';
    this.newCourseFile = '';
    this.selectedFileName = '';
    this.showUploadModal = false;
  }

  awardCustomXp(student: any): void {
    const amount = this.customXpAmounts[student.email];
    if (!amount || amount <= 0) {
      this.showToast('⚠️ Veuillez entrer un montant XP valide (> 0).');
      return;
    }
    this.addStudentXp(student, amount);
    this.customXpAmounts[student.email] = 0; // reset
  }

  // ── Action: Start live ────────────────────────────────────────
  startLive(): void {
    this.done['live'] = true;
    this.addXp(30); // live started XP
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

  // ── Action: Manage students ──
  manageStudents(): void {
    this.done['students'] = true;
    this.loadStudentsList();
    this.showManageStudentsModal = true;
  }

  loadStudentsXp(): void {
    this.loadStudentsList();
  }

  addStudentXp(student: any, amount: number): void {
    student.xp += amount;
    localStorage.setItem(`minassa_student_xp_${student.email}`, String(student.xp));
    const currentUser = this.auth.getUser();
    if (currentUser && currentUser.email === student.email) {
      localStorage.setItem('minassa_student_xp', String(student.xp));
    }
    const lvl = this.getLevelForStudentXp(student.xp);
    student.level = lvl.name;
    this.addXp(10); // Reward teacher +10 XP for awarding XP to students!
    this.showToast(`✨ +${amount} XP attribués à ${student.name} !`);
    this.loadProfiles();
  }

  // ── Action: Track engagement ──
  trackEngage(): void {
    this.done['engage'] = true;
    this.showEngagementModal = true;
  }

  // ── Action: Explore profiles ──
  exploreProfiles(): void {
    this.showProfilesModal = true;
  }

  // ── Action: Open messages ──
  openMessages(): void {
    this.done['messages'] = true;
    this.showMessagesModal = true;
  }

  openChat(student: any): void {
    this.activeChatUser = student;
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

    setTimeout(() => {
      const replyMsg = {
        from: this.activeChatUser.name,
        to: 'Vous',
        text: `Merci pour vos remarques, Monsieur ! J'étudie d'arrache-pied. 📖`,
        time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      };
      allMsgs.push(replyMsg);
      localStorage.setItem('minassa_messages', JSON.stringify(allMsgs));
      this.directMessages.push(replyMsg);
    }, 1500);
  }

  // ── Action: Manage Certifications ──
  manageCertifications(): void {
    this.done['certifs'] = true;
    this.showCertifsModal = true;
  }

  addQuestionToCert(): void {
    this.newCertQuestions.push({ q: '', options: ['', ''], answer: 0 });
  }

  removeQuestionFromCert(index: number): void {
    if (this.newCertQuestions.length > 1) {
      this.newCertQuestions.splice(index, 1);
    } else {
      this.showToast('⚠️ Vous devez avoir au moins une question.');
    }
  }

  addOptionToQuestion(qIdx: number): void {
    this.newCertQuestions[qIdx].options.push('');
  }

  removeOptionFromQuestion(qIdx: number, optIdx: number): void {
    if (this.newCertQuestions[qIdx].options.length > 2) {
      this.newCertQuestions[qIdx].options.splice(optIdx, 1);
      if (this.newCertQuestions[qIdx].answer >= this.newCertQuestions[qIdx].options.length) {
        this.newCertQuestions[qIdx].answer = 0;
      }
    } else {
      this.showToast('⚠️ Une question doit avoir au moins 2 options.');
    }
  }

  createCertification(): void {
    if (!this.newCertTitle.trim()) {
      this.showToast('⚠️ Veuillez entrer un titre pour la certification.');
      return;
    }
    // Validate each question
    for (let i = 0; i < this.newCertQuestions.length; i++) {
      const q = this.newCertQuestions[i];
      if (!q.q.trim()) {
        this.showToast(`⚠️ Veuillez remplir la question #${i + 1}.`);
        return;
      }
      for (let j = 0; j < q.options.length; j++) {
        if (!q.options[j].trim()) {
          this.showToast(`⚠️ Veuillez remplir l'option #${j + 1} de la question #${i + 1}.`);
          return;
        }
      }
    }

    const code = 'CERT-' + Math.floor(100000 + Math.random() * 900000);
    const cert = {
      id: code,
      title: this.newCertTitle.trim(),
      teacher: this.teacher.name || 'Enseignant',
      date: new Date().toLocaleDateString('fr-FR'),
      questions: this.newCertQuestions.map(q => ({
        q: q.q.trim(),
        options: q.options.map(opt => opt.trim()),
        answer: Number(q.answer)
      }))
    };

    // Load existing list first so we don't overwrite others!
    let allCerts: any[] = [];
    const stored = localStorage.getItem('minassa_created_certifications');
    if (stored) {
      try { allCerts = JSON.parse(stored); } catch { allCerts = []; }
    }
    allCerts.push(cert);
    localStorage.setItem('minassa_created_certifications', JSON.stringify(allCerts));
    
    // Refresh teacher's list
    this.createdCertifications = allCerts.filter((c: any) => c.teacher === this.teacher.name);
    
    this.addXp(25); // certification created XP
    
    // Reset
    this.newCertTitle = '';
    this.newCertQuestions = [{ q: '', options: ['', ''], answer: 0 }];
    
    this.showToast('🎓 Nouvelle certification créée avec succès !');
    this.loadProfiles();
  }

  loadCreatedCertifications(): void {
    const stored = localStorage.getItem('minassa_created_certifications');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        this.createdCertifications = parsed.filter((c: any) => c.teacher === this.teacher.name);
      } catch {
        this.createdCertifications = [];
      }
    }
  }

  viewProfile(profile: any): void {
    this.selectedProfileDetail = profile;
    this.showProfileDetailModal = true;
    
    // Retrieve courses list to filter
    let courses: any[] = [];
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
    
    if (profile.role === 'teacher') {
      this.profileDetailCourses = courses.filter(c => c.teacher === profile.name);
    } else {
      this.profileDetailCourses = [];
    }
  }

  closeModal(): void {
    this.showManageStudentsModal = false;
    this.showProfilesModal = false;
    this.showEngagementModal = false;
    this.showMessagesModal = false;
    this.showCertifsModal = false;
    this.showChatModal = false;
    this.showUploadModal = false;
    this.showProfileDetailModal = false;
    this.selectedProfileDetail = null;
  }

  trackByFn(index: number, item: any): any {
    return index;
  }

  loadXp(): void {
    const key = `minassa_teacher_xp_${this.teacher.email}`;
    const stored = localStorage.getItem(key);
    if (stored) {
      this.xp = parseInt(stored, 10);
    } else {
      const coursesXp = (this.stats.courses || 0) * 20;
      const videosXp = (this.stats.videos || 0) * 15;
      const livesXp = (this.stats.lives || 0) * 30;
      const certsXp = (this.createdCertifications.length || 0) * 25;
      this.xp = coursesXp + videosXp + livesXp + certsXp;
      localStorage.setItem(key, String(this.xp));
    }
  }

  addXp(amount: number): void {
    this.xp += amount;
    const key = `minassa_teacher_xp_${this.teacher.email}`;
    localStorage.setItem(key, String(this.xp));
    // Trigger storage event manually so other tabs update too!
    localStorage.setItem('minassa_teacher_xp_update_trigger', String(Date.now()));
  }

  getLevel() {
    let lv = this.TEACHER_LEVELS[0];
    for (const l of this.TEACHER_LEVELS) {
      if (this.xp >= l.min) {
        lv = l;
      } else {
        break;
      }
    }
    const idx = this.TEACHER_LEVELS.indexOf(lv);
    const next = this.TEACHER_LEVELS[idx + 1];
    const pct = next ? Math.round(((this.xp - lv.min) / (next.min - lv.min)) * 100) : 100;
    return { ...lv, pct, next: next ? next.name : null };
  }

  getLevelForStudentXp(xpVal: number) {
    let lv = this.STUDENT_LEVELS[0];
    for (const l of this.STUDENT_LEVELS) {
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
        const txpVal = storedTxp ? parseInt(storedTxp, 10) : 100;
        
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
        const xpKey = `minassa_student_xp_${u.email}`;
        const storedXp = localStorage.getItem(xpKey);
        const xpVal = storedXp ? parseInt(storedXp, 10) : 0;
        const lvl = this.getLevelForStudentXp(xpVal);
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

  loadStudentsList(): void {
    let db: any[] = [];
    const storedDb = localStorage.getItem('minassa_users_db');
    if (storedDb) {
      try { db = JSON.parse(storedDb); } catch { db = []; }
    }
    const studentsOnly = db.filter(u => u.role === 'student');
    if (studentsOnly.length === 0) {
      this.studentsList = [
        { name: "Youssef Ammar", email: "youssef@minassa.tn", subject: "Développement Web", level: "Apprenti", xp: 15 }
      ];
      return;
    }

    this.studentsList = studentsOnly.map(u => {
      const xpKey = `minassa_student_xp_${u.email}`;
      const storedXp = localStorage.getItem(xpKey);
      const xpVal = storedXp ? parseInt(storedXp, 10) : 0;
      const lvl = this.getLevelForStudentXp(xpVal);
      return {
        name: `${u.firstName} ${u.lastName}`,
        email: u.email,
        subject: 'Étudiant Minassa',
        level: lvl.name,
        xp: xpVal
      };
    });
    this.stats.students = this.studentsList.length;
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