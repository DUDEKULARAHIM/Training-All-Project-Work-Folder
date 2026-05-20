import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { PrescriptionService } from './prescription.service';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-prescriptions',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Create prescription</h2>

    <div class="card shadow-sm">
      <div class="card-body">
        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label">EMR ID</label>
              <input type="number" class="form-control" formControlName="emrID">
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label">Doctor ID</label>
              <input type="number" class="form-control" formControlName="doctorID">
            </div>
          </div>

          <div class="d-flex justify-content-between align-items-center mb-2">
            <h6 class="mb-0">Prescription items</h6>
            <button type="button" class="btn btn-sm btn-outline-primary" (click)="addItem()">
              <i class="bi bi-plus-lg"></i> Add item
            </button>
          </div>

          <div formArrayName="prescriptionItems">
            @for (item of items.controls; track $index; let i = $index) {
              <div class="card mb-2" [formGroupName]="i">
                <div class="card-body py-3">
                  <div class="row g-2">
                    <div class="col-md-3">
                      <label class="form-label small">Medicine</label>
                      <input type="text" class="form-control" formControlName="medicine">
                    </div>
                    <div class="col-md-3">
                      <label class="form-label small">Dosage</label>
                      <input type="text" class="form-control" formControlName="dosage" placeholder="e.g. 500mg">
                    </div>
                    <div class="col-md-3">
                      <label class="form-label small">Frequency</label>
                      <input type="text" class="form-control" formControlName="frequency" placeholder="e.g. 2x/day">
                    </div>
                    <div class="col-md-2">
                      <label class="form-label small">Duration</label>
                      <input type="text" class="form-control" formControlName="duration" placeholder="e.g. 7 days">
                    </div>
                    <div class="col-md-1 d-flex align-items-end">
                      <button type="button" class="btn btn-outline-danger w-100" (click)="removeItem(i)" [disabled]="items.length === 1">
                        <i class="bi bi-trash"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            }
          </div>

          <button type="submit" class="btn btn-primary mt-3" [disabled]="form.invalid || saving()">
            @if (saving()) { <span class="spinner-border spinner-border-sm me-2"></span> }
            Create prescription
          </button>
        </form>
      </div>
    </div>
  `
})
export class PrescriptionsComponent {
  private fb = inject(FormBuilder);
  private svc = inject(PrescriptionService);
  private toast = inject(ToastService);

  saving = signal(false);

  form = this.fb.nonNullable.group({
    emrID: [0, [Validators.required, Validators.min(1)]],
    doctorID: [0, [Validators.required, Validators.min(1)]],
    prescriptionItems: this.fb.array([this.newItem()])
  });

  get items(): FormArray<FormGroup> {
    return this.form.get('prescriptionItems') as FormArray<FormGroup>;
  }

  newItem(): FormGroup {
    return this.fb.group({
      medicine: ['', Validators.required],
      dosage: ['', Validators.required],
      frequency: ['', Validators.required],
      duration: ['', Validators.required]
    });
  }

  addItem(): void { this.items.push(this.newItem()); }
  removeItem(i: number): void { if (this.items.length > 1) this.items.removeAt(i); }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.svc.create(this.form.getRawValue() as never).subscribe({
      next: () => { this.saving.set(false); this.toast.success('Prescription created.'); this.form.reset(); this.items.clear(); this.items.push(this.newItem()); },
      error: err => { this.saving.set(false); this.toast.error(err?.error?.Message || err?.error?.error || 'Failed to create prescription.'); }
    });
  }
}
