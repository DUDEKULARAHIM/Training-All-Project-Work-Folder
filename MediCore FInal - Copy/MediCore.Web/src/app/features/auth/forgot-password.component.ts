import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="container py-5">
      <div class="row justify-content-center">
        <div class="col-md-5">
          <div class="card shadow-sm">
            <div class="card-body p-4">
              <h4 class="mb-3">Reset password</h4>

              <form [formGroup]="form" (ngSubmit)="submit()">
                <div class="mb-3">
                  <label class="form-label">Email</label>
                  <input type="email" class="form-control" formControlName="email">
                </div>
                <div class="mb-3">
                  <label class="form-label">New password</label>
                  <input type="password" class="form-control" formControlName="newPassword">
                </div>
                <div class="mb-3">
                  <label class="form-label">Confirm password</label>
                  <input type="password" class="form-control" formControlName="confirmPassword">
                </div>

                <button type="submit" class="btn btn-primary w-100" [disabled]="form.invalid || loading()">
                  @if (loading()) {
                    <span class="spinner-border spinner-border-sm me-2"></span>
                  }
                  Reset password
                </button>
              </form>

              <div class="text-center mt-3 small">
                <a routerLink="/login">Back to sign in</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  loading = signal(false);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required]
  });

  submit(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    if (v.newPassword !== v.confirmPassword) {
      this.toast.error('Passwords do not match.');
      return;
    }
    this.loading.set(true);
    this.auth.forgotPassword(v).subscribe({
      next: () => {
        this.loading.set(false);
        this.toast.success('Password reset successfully.');
        this.router.navigate(['/login']);
      },
      error: err => {
        this.loading.set(false);
        const msg = typeof err?.error === 'string' ? err.error : (err?.error?.error || 'Reset failed.');
        this.toast.error(msg);
      }
    });
  }
}
