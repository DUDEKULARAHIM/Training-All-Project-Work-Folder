import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/auth/auth.models';
import { ToastService } from '../../shared/toast/toast.service';

const passwordsMatchValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const pw = group.get('password')?.value;
  const cf = group.get('confirmPassword')?.value;
  if (!cf) return null;
  return pw === cf ? null : { passwordMismatch: true };
};

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="container py-5">
      <div class="row justify-content-center">
        <div class="col-md-6">
          <div class="card shadow-sm">
            <div class="card-body p-4">
              <h4 class="mb-3">Create account</h4>

              <form [formGroup]="form" (ngSubmit)="submit()">
                <div class="mb-3">
                  <label class="form-label">Full name</label>
                  <input type="text" class="form-control" formControlName="name">
                </div>

                <div class="mb-3">
                  <label class="form-label">Email</label>
                  <input type="email" class="form-control" formControlName="email">
                </div>

                <div class="mb-3">
                  <label class="form-label">Password</label>
                  <input type="password" class="form-control" formControlName="password"
                         autocomplete="new-password">
                  <div class="form-text">
                    Min 8 characters, with uppercase, lowercase, digit, and a special character.
                  </div>
                </div>

                <div class="mb-3">
                  <label class="form-label">Confirm password</label>
                  <input type="password"
                         class="form-control"
                         [class.is-invalid]="showMismatch()"
                         formControlName="confirmPassword"
                         autocomplete="new-password">
                  @if (showMismatch()) {
                    <div class="invalid-feedback">Passwords do not match.</div>
                  }
                </div>

                <div class="mb-3">
                  <label class="form-label">Phone</label>
                  <input type="tel" class="form-control" formControlName="phone">
                </div>

                <div class="mb-3">
                  <label class="form-label">Role</label>
                  <select class="form-select" formControlName="roleName">
                    @for (r of roles; track r) {
                      <option [value]="r">{{ r }}</option>
                    }
                  </select>
                  <div class="form-text">Self-registration is typically for Patient. Other roles may require Admin approval.</div>
                </div>

                <button type="submit" class="btn btn-primary w-100" [disabled]="form.invalid || loading()">
                  @if (loading()) {
                    <span class="spinner-border spinner-border-sm me-2"></span>
                  }
                  Register
                </button>
              </form>

              <div class="text-center mt-3 small">
                Already have an account? <a routerLink="/login">Sign in</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  loading = signal(false);
  roles = Object.values(Role);

  form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
    phone: [''],
    roleName: [Role.Patient, Validators.required]
  }, { validators: passwordsMatchValidator });

  showMismatch(): boolean {
    const cf = this.form.get('confirmPassword');
    return !!cf?.touched && this.form.errors?.['passwordMismatch'] === true;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const v = this.form.getRawValue();
    this.auth.register({
      name: v.name,
      email: v.email,
      password: v.password,
      phone: v.phone,
      roleName: v.roleName
    }).subscribe({
      next: () => {
        this.loading.set(false);
        this.toast.success('Account created. Please sign in.');
        this.router.navigate(['/login']);
      },
      error: err => {
        this.loading.set(false);
        const msg = err?.error?.error || err?.error?.message || 'Registration failed.';
        this.toast.error(msg);
      }
    });
  }
}
