import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { EmrResponse, EmrService } from './emr.service';
import { ToastService } from '../../shared/toast/toast.service';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-emr',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Electronic Medical Records</h2>

    <div class="row g-4">
      <div class="col-lg-5">
        <div class="card shadow-sm">
          <div class="card-body">
            <h5 class="card-title">Create EMR entry</h5>
            <form [formGroup]="form" (ngSubmit)="submit()">
              <div class="mb-3">
                <label class="form-label">Patient ID</label>
                <input type="number" class="form-control" formControlName="patientID">
              </div>
              <div class="mb-3">
                <label class="form-label">Doctor ID</label>
                <input type="number" class="form-control" formControlName="doctorID">
              </div>
              <div class="mb-3">
                <label class="form-label">Diagnosis</label>
                <textarea class="form-control" rows="2" formControlName="diagnosis"></textarea>
              </div>
              <div class="mb-3">
                <label class="form-label">Treatment plan</label>
                <textarea class="form-control" rows="3" formControlName="treatmentPlan"></textarea>
              </div>
              <button class="btn btn-primary" [disabled]="form.invalid || saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-2"></span> }
                Save EMR
              </button>
            </form>
          </div>
        </div>
      </div>

      <div class="col-lg-7">
        <div class="card shadow-sm">
          <div class="card-body">
            <h5 class="card-title">Look up patient EMRs</h5>
            <form [formGroup]="lookupForm" class="d-flex gap-2 mb-3">
              <input type="number" class="form-control" placeholder="Patient ID" formControlName="patientId">
              <button class="btn btn-outline-primary" (click)="load()" [disabled]="lookupForm.invalid">Load</button>
            </form>

            @if (records().length > 0) {
              <div class="list-group">
                @for (r of records(); track r.emrId) {
                  <div class="list-group-item">
                    <div class="d-flex justify-content-between">
                      <strong>EMR #{{ r.emrId }}</strong>
                      <small class="text-muted">{{ r.date | date: 'short' }}</small>
                    </div>
                    <div><span class="text-muted">Diagnosis:</span> {{ r.diagnosis }}</div>
                    <div><span class="text-muted">Treatment:</span> {{ r.treatmentPlan }}</div>
                  </div>
                }
              </div>
            } @else if (loaded()) {
              <div class="alert alert-info mb-0">No records found for that patient.</div>
            }
          </div>
        </div>
      </div>
    </div>
  `
})
export class EmrComponent {
  private fb = inject(FormBuilder);
  private svc = inject(EmrService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);

  saving = signal(false);
  loaded = signal(false);
  records = signal<EmrResponse[]>([]);

  form = this.fb.nonNullable.group({
    patientID: [0, [Validators.required, Validators.min(1)]],
    doctorID: [this.auth.user()?.userId ?? 0, [Validators.required, Validators.min(1)]],
    diagnosis: ['', Validators.required],
    treatmentPlan: ['', Validators.required]
  });

  lookupForm = this.fb.nonNullable.group({
    patientId: [0, [Validators.required, Validators.min(1)]]
  });

  constructor() {
    const qp = this.route.snapshot.queryParamMap.get('patientId');
    const pid = qp ? Number(qp) : 0;
    if (pid > 0) {
      this.form.patchValue({ patientID: pid });
      this.lookupForm.patchValue({ patientId: pid });
      this.load();
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.svc.create(this.form.getRawValue()).subscribe({
      next: r => { this.saving.set(false); this.toast.success(`EMR #${r.emrId} created.`); this.form.reset({ patientID: 0, doctorID: 0, diagnosis: '', treatmentPlan: '' }); },
      error: err => { this.saving.set(false); this.toast.error(err?.error?.error || 'Failed to create EMR.'); }
    });
  }

  load(): void {
    const id = Number(this.lookupForm.value.patientId);
    if (!id) return;
    this.svc.getByPatient(id).subscribe({
      next: list => { this.records.set(list); this.loaded.set(true); },
      error: err => this.toast.error(typeof err?.error === 'string' ? err.error : 'Failed to load EMRs.')
    });
  }
}
