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

  constructor(private router: Router, private auth: AuthService) {}

  onSignin(): void {
    if (!this.email || !this.password) {
      this.errorMsg = 'Veuillez remplir tous les champs.';
      return;
    }

    this.loading = true;
    this.errorMsg = '';

    this.auth.signin(this.email, this.password).subscribe({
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
}