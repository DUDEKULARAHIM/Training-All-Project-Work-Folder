import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LabTestService, LabTestSummary } from './lab-test.service';
import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/auth/auth.models';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-lab-tests',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Lab tests</h2>

    <ul class="nav nav-tabs mb-3">
      @if (canCreate()) {
        <li class="nav-item"><button class="nav-link" [class.active]="tab() === 'create'" (click)="tab.set('create')">Order test</button></li>
      }
      @if (canList()) {
        <li class="nav-item"><button class="nav-link" [class.active]="tab() === 'pending'" (click)="setTab('pending')">Pending</button></li>
        <li class="nav-item"><button class="nav-link" [class.active]="tab() === 'all'" (click)="setTab('all')">All tests</button></li>
      }
    </ul>

    @if (tab() === 'create') {
      <div class="card shadow-sm card-form">
        <div class="card-body">
          <form [formGroup]="form" (ngSubmit)="create()">
            <div class="row">
              <div class="col-md-6 mb-3">
                <label class="form-label">Patient ID</label>
                <input type="number" class="form-control" formControlName="patientID">
              </div>
              <div class="col-md-6 mb-3">
                <label class="form-label">Technician ID</label>
                <input type="number" class="form-control" formControlName="technicianID">
                <div class="form-text">User ID of the lab technician who will run the test.</div>
              </div>
            </div>

            @if (isAdmin()) {
              <div class="mb-3">
                <label class="form-label">Doctor ID <span class="text-danger">*</span></label>
                <input type="number" class="form-control" formControlName="doctorID">
                <div class="form-text">
                  Required when an Admin orders. Set the User ID of the doctor the test is being ordered for.
                </div>
              </div>
            }

            <div class="mb-3">
              <label class="form-label">Test type</label>
              <input type="text" class="form-control" formControlName="type" placeholder="e.g. CBC, X-Ray">
            </div>
            <div class="row">
              <div class="col-md-6 mb-3">
                <label class="form-label">Date</label>
                <input type="datetime-local" class="form-control" formControlName="date">
              </div>
              <div class="col-md-6 mb-3 d-flex align-items-end">
                <div class="form-check">
                  <input class="form-check-input" type="checkbox" formControlName="status" id="ltStatus">
                  <label class="form-check-label" for="ltStatus">Completed?</label>
                </div>
              </div>
            </div>
            <button class="btn btn-primary" [disabled]="form.invalid || saving()">
              @if (saving()) { <span class="spinner-border spinner-border-sm me-2"></span> }
              Order test
            </button>
          </form>
        </div>
      </div>
    } @else {
      <div class="card shadow-sm">
        <div class="card-body">
          @if (loading()) {
            <div class="text-center py-3"><span class="spinner-border"></span></div>
          } @else if (rows().length === 0) {
            <div class="alert alert-info mb-0">No tests found.</div>
          } @else {
            <div class="table-responsive">
              <table class="table table-sm mb-0">
                <thead class="table-light">
                  <tr><th>ID</th><th>Patient</th><th>Technician</th><th>Type</th><th>Date</th><th>Status</th></tr>
                </thead>
                <tbody>
                  @for (r of rows(); track r.labTestID) {
                    <tr>
                      <td>{{ r.labTestID }}</td>
                      <td>{{ r.patientID }}</td>
                      <td>{{ r.technicianID }}</td>
                      <td>{{ r.type }}</td>
                      <td>{{ r.date }}</td>
                      <td>{{ r.status }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>
    }
  `
})
export class LabTestsComponent {
  private fb = inject(FormBuilder);
  private svc = inject(LabTestService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  tab = signal<'create' | 'pending' | 'all'>('create');
  saving = signal(false);
  loading = signal(false);
  rows = signal<LabTestSummary[]>([]);

  form = this.fb.nonNullable.group({
    patientID: [0, [Validators.required, Validators.min(1)]],
    technicianID: [0, [Validators.required, Validators.min(1)]],
    type: ['', Validators.required],
    date: [new Date().toISOString().slice(0, 16), Validators.required],
    status: [false],
    doctorID: [0]
  });

  isAdmin(): boolean { return this.auth.hasRole(Role.Admin); }
  canCreate(): boolean { return this.auth.hasRole([Role.Doctor, Role.Admin]); }
  canList(): boolean { return this.auth.hasRole([Role.Lab_Technician, Role.Admin]); }

  setTab(t: 'pending' | 'all'): void {
    this.tab.set(t);
    this.loading.set(true);
    const obs = t === 'pending' ? this.svc.pending() : this.svc.all();
    obs.subscribe({
      next: list => { this.rows.set(list); this.loading.set(false); },
      error: err => {
        this.loading.set(false);
        this.rows.set([]);
        this.toast.error(extractError(err) || 'Failed to load tests.');
      }
    });
  }

  create(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();

    if (this.isAdmin() && (!v.doctorID || v.doctorID <= 0)) {
      this.toast.error('Doctor ID is required when an Admin orders a lab test.');
      return;
    }

    this.saving.set(true);
    this.svc.create({
      patientID: Number(v.patientID),
      technicianID: Number(v.technicianID),
      type: v.type,
      date: new Date(v.date).toISOString(),
      status: v.status,
      doctorID: this.isAdmin() ? Number(v.doctorID) : null
    }).subscribe({
      next: r => { this.saving.set(false); this.toast.success(r.message || 'Lab test ordered.'); },
      error: err => { this.saving.set(false); this.toast.error(extractError(err) || 'Order failed.'); }
    });
  }
}

function extractError(err: unknown): string {
  const e = err as { error?: unknown; status?: number; message?: string } | null;
  if (!e) return '';
  // .NET often returns { Message: "..." } or { error: "..." } or a raw string body.
  if (typeof e.error === 'string') return e.error;
  const body = e.error as { Message?: string; message?: string; error?: string; title?: string } | undefined;
  return body?.Message || body?.message || body?.error || body?.title || e.message || '';
}
