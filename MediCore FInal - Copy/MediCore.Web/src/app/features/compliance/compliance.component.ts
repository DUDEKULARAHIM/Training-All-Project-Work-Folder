import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ComplianceService } from './compliance.service';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-compliance',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Compliance record</h2>

    <div class="card shadow-sm card-form">
      <div class="card-body">
        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="mb-3">
            <label class="form-label">Patient ID</label>
            <input type="number" class="form-control" formControlName="patientID">
          </div>
          <div class="mb-3">
            <label class="form-label">Type</label>
            <input type="text" class="form-control" formControlName="type" placeholder="e.g. HIPAA">
          </div>
          <div class="mb-3">
            <label class="form-label">Result</label>
            <input type="text" class="form-control" formControlName="result" placeholder="e.g. Pass / Fail">
          </div>
          <div class="mb-3">
            <label class="form-label">Note</label>
            <textarea class="form-control" rows="3" formControlName="note"></textarea>
          </div>

          <button class="btn btn-primary" [disabled]="form.invalid || saving()">
            @if (saving()) { <span class="spinner-border spinner-border-sm me-2"></span> }
            Save record
          </button>
        </form>
      </div>
    </div>
  `
})
export class ComplianceComponent {
  private fb = inject(FormBuilder);
  private svc = inject(ComplianceService);
  private toast = inject(ToastService);

  saving = signal(false);

  form = this.fb.nonNullable.group({
    patientID: [0, [Validators.required, Validators.min(1)]],
    type: ['', Validators.required],
    result: ['', Validators.required],
    note: ['']
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.svc.create({
      patientID: Number(v.patientID),
      type: v.type,
      result: v.result,
      note: v.note
    }).subscribe({
      next: r => {
        this.saving.set(false);
        const id = r.complianceId ?? r['ComplianceId'];
        this.toast.success(id ? `Compliance record #${id} created.` : 'Compliance record created.');
        this.form.reset({ patientID: 0, type: '', result: '', note: '' });
      },
      error: err => { this.saving.set(false); this.toast.error(typeof err?.error === 'string' ? err.error : 'Save failed.'); }
    });
  }
}
