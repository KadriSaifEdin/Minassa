import { Component, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-signin',
  imports: [RouterLink, FormsModule, CommonModule],
  templateUrl: './signin.html',
  styleUrl: './signin.css',
  encapsulation: ViewEncapsulation.None,
})
export class Signin {

  role: 'student' | 'teacher' = 'student';
  email = '';
  password = '';
  errorMsg = '';
  loading = false;

  // Forgot password flow
  showForgotModal = false;
  forgotEmail = '';
  forgotSuccessMsg = '';
  forgotErrorMsg = '';

  constructor(private router: Router, private auth: AuthService) {}

  onSignin(): void {
    if (!this.email || !this.password) {
      this.errorMsg = 'Veuillez remplir tous les champs.';
      return;
    }

    this.loading = true;
    this.errorMsg = '';

    this.auth.signin(this.email, this.password, this.role).subscribe({
      next: (res) => {
        this.loading = false;
        // Route based on role returned by the backend
        if (res.user.role === 'teacher') {
          this.router.navigate(['/teacher']);
        } else {
          this.router.navigate(['/student']);
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err.error?.message || 'Email ou mot de passe incorrect.';
      }
    });
  }

  openForgotPassword(event: Event): void {
    event.preventDefault();
    this.forgotEmail = '';
    this.forgotSuccessMsg = '';
    this.forgotErrorMsg = '';
    this.showForgotModal = true;
  }

  submitForgotPassword(): void {
    this.forgotSuccessMsg = '';
    this.forgotErrorMsg = '';
    if (!this.forgotEmail.trim()) {
      this.forgotErrorMsg = 'Veuillez saisir votre adresse email.';
      return;
    }

    let db: any[] = [];
    const storedDb = localStorage.getItem('minassa_users_db');
    if (storedDb) {
      try { db = JSON.parse(storedDb); } catch { db = []; }
    }

    // Default mock check if DB is empty
    if (db.length === 0) {
      db = [
        { id: 't-1', firstName: 'Mohamed', lastName: 'Salah', email: 'teacher@minassa.tn', password: '123', role: 'teacher' },
        { id: 's-1', firstName: 'Youssef', lastName: 'Ammar', email: 'youssef@minassa.tn', password: '123', role: 'student' }
      ];
    }

    const matched = db.find(u => u.email.toLowerCase() === this.forgotEmail.trim().toLowerCase());
    if (matched) {
      this.forgotSuccessMsg = `Mot de passe retrouvé ! Votre mot de passe est : "${matched.password}".`;
    } else {
      this.forgotErrorMsg = `Aucun compte n'est enregistré avec cet e-mail.`;
    }
  }

  closeForgotModal(): void {
    this.showForgotModal = false;
  }
}