import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DispenseService } from './dispense.service';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-dispense',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Dispense medicines</h2>

    <div class="card shadow-sm card-form">
      <div class="card-body">
        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="mb-3">
            <label class="form-label">Prescription ID</label>
            <input type="number" class="form-control" formControlName="prescriptionID">
            <div class="form-text">Enter the prescription you want to dispense. Stock and prescription status will be updated.</div>
          </div>

          <button class="btn btn-primary" type="submit" [disabled]="form.invalid || saving()">
            @if (saving()) { <span class="spinner-border spinner-border-sm me-2"></span> }
            Dispense
          </button>
        </form>

        @if (response()) {
          <div class="alert alert-success mt-4 mb-0">
            <strong>Done.</strong> <pre class="mb-0 mt-2 small">{{ response() | json }}</pre>
          </div>
        }
      </div>
    </div>
  `
})
export class DispenseComponent {
  private fb = inject(FormBuilder);
  private svc = inject(DispenseService);
  private toast = inject(ToastService);

  saving = signal(false);
  response = signal<unknown>(null);

  form = this.fb.nonNullable.group({
    prescriptionID: [0, [Validators.required, Validators.min(1)]]
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.svc.dispense({ prescriptionID: Number(this.form.value.prescriptionID) }).subscribe({
      next: r => { this.saving.set(false); this.response.set(r); this.toast.success('Prescription dispensed.'); },
      error: err => {
        this.saving.set(false);
        const msg = typeof err?.error === 'string' ? err.error : (err?.error?.error || err?.error?.message || 'Dispense failed.');
        this.toast.error(msg);
      }
    });
  }
}
