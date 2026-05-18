import { Component, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-signup',
  imports: [RouterLink, FormsModule, CommonModule],
  templateUrl: './signup.html',
  styleUrl: './signup.css',
  encapsulation: ViewEncapsulation.None,
})
export class Signup {

  prenom = '';
  nom = '';
  email = '';
  password = '';
  confirm = '';
  termsAccepted = false;
  role: 'student' | 'teacher' = 'student';
  strengthScore = 0;
  errorMsg = '';
  loading = false;
  strengthLabels = ['', 'Faible', 'Moyen', 'Bien', 'Fort'];

  constructor(private router: Router, private auth: AuthService) {}

  get strengthLabel(): string {
    return this.password.length === 0 ? '' : this.strengthLabels[this.strengthScore];
  }

  updateStrength(): void {
    const val = this.password;
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    this.strengthScore = val.length === 0 ? 0 : score;
  }

  onSignup(): void {
    this.errorMsg = '';

    if (!this.prenom || !this.nom || !this.email || !this.password) {
      this.errorMsg = 'Veuillez remplir tous les champs obligatoires.';
      return;
    }
    if (this.password !== this.confirm) {
      this.errorMsg = 'Les mots de passe ne correspondent pas.';
      return;
    }
    if (!this.termsAccepted) {
      this.errorMsg = 'Vous devez accepter les conditions d\'utilisation.';
      return;
    }

    this.loading = true;

    this.auth.signup({
      firstName: this.prenom,
      lastName: this.nom,
      email: this.email,
      password: this.password,
      role: this.role,
    }).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.user.role === 'teacher') {
          this.router.navigate(['/teacher']);
        } else {
          this.router.navigate(['/student']);
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err.error?.message || 'Une erreur est survenue. Réessayez.';
      }
    });
  }
}
