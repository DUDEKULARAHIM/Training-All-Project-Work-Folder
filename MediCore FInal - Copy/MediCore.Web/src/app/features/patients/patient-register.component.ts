import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { PatientService } from './patient.service';
import { Gender } from '../../core/auth/auth.models';
import { ToastService } from '../../shared/toast/toast.service';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-patient-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Register patient</h2>

    <div class="card shadow-sm card-form">
      <div class="card-body">
        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="mb-3">
            <label class="form-label">User ID</label>
            <input type="number" class="form-control" formControlName="userID">
            <div class="form-text">Existing User account ID linked to this patient.</div>
          </div>

          <div class="mb-3">
            <label class="form-label">Name</label>
            <input type="text" class="form-control" formControlName="name">
          </div>

          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label">Date of birth</label>
              <input type="date" class="form-control" formControlName="dob">
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label">Gender</label>
              <select class="form-select" formControlName="gender">
                @for (g of genders; track g) {
                  <option [value]="g">{{ g }}</option>
                }
              </select>
            </div>
          </div>

          <div class="mb-3">
            <label class="form-label">Address</label>
            <textarea class="form-control" rows="2" formControlName="address" maxlength="300"></textarea>
          </div>

          <div class="mb-3">
            <label class="form-label">Insurance ID (optional)</label>
            <input type="number" class="form-control" formControlName="insuranceID">
          </div>

          <button class="btn btn-primary" type="submit" [disabled]="form.invalid || loading()">
            @if (loading()) { <span class="spinner-border spinner-border-sm me-2"></span> }
            Register patient
          </button>
        </form>
      </div>
    </div>
  `
})
export class PatientRegisterComponent {
  private fb = inject(FormBuilder);
  private svc = inject(PatientService);
  private router = inject(Router);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  loading = signal(false);
  genders = Object.values(Gender);

  form = this.fb.nonNullable.group({
    userID: [this.auth.user()?.userId ?? 0, [Validators.required, Validators.min(1)]],
    name: ['', Validators.required],
    dob: ['', Validators.required],
    gender: [Gender.Male, Validators.required],
    address: ['', [Validators.required, Validators.maxLength(300)]],
    insuranceID: [null as number | null]
  });

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    const v = this.form.getRawValue();
    this.svc.register({
      userID: Number(v.userID),
      name: v.name,
      dob: v.dob,
      gender: v.gender,
      address: v.address,
      insuranceID: v.insuranceID ? Number(v.insuranceID) : null
    }).subscribe({
      next: res => {
        this.loading.set(false);
        this.toast.success(res.message || 'Patient registered.');
        this.router.navigate(['/patients']);
      },
      error: err => {
        this.loading.set(false);
        const msg = err?.error?.error || 'Failed to register patient.';
        this.toast.error(msg);
      }
    });
  }
}
