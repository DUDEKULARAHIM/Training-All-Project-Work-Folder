import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { PrescriptionService, QueuedPrescriptionDto } from '../prescriptions/prescription.service';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-pharmacy',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Pharmacy queue</h2>

    <div class="card shadow-sm mb-3">
      <div class="card-body">
        <form [formGroup]="form" class="row g-2 align-items-end">
          <div class="col-md-3">
            <label class="form-label">Page</label>
            <input type="number" min="1" class="form-control" formControlName="pageNumber">
          </div>
          <div class="col-md-3">
            <label class="form-label">Page size</label>
            <input type="number" min="1" class="form-control" formControlName="pageSize">
          </div>
          <div class="col-md-3">
            <label class="form-label">Doctor ID (optional)</label>
            <input type="number" class="form-control" formControlName="doctorId">
          </div>
          <div class="col-md-3">
            <button type="button" class="btn btn-primary w-100" (click)="load()">Refresh queue</button>
          </div>
        </form>
      </div>
    </div>

    <div class="card shadow-sm">
      <div class="card-body">
        @if (loading()) {
          <div class="text-center py-4"><span class="spinner-border"></span></div>
        } @else if (items().length === 0) {
          <div class="alert alert-info mb-0">Queue is empty.</div>
        } @else {
          <div class="table-responsive">
            <table class="table table-sm mb-0">
              <thead class="table-light">
                <tr>
                  <th>Prescription</th><th>Doctor</th><th>Patient</th><th>Status</th><th>Date</th>
                </tr>
              </thead>
              <tbody>
                @for (q of items(); track q.prescriptionID) {
                  <tr>
                    <td>#{{ q.prescriptionID }}</td>
                    <td>{{ q.doctorID }}</td>
                    <td>{{ q.patientID }}</td>
                    <td><span class="badge bg-warning">{{ q.status || 'queued' }}</span></td>
                    <td>{{ q.date }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `
})
export class PharmacyComponent {
  private fb = inject(FormBuilder);
  private svc = inject(PrescriptionService);
  private toast = inject(ToastService);

  loading = signal(false);
  items = signal<QueuedPrescriptionDto[]>([]);

  form = this.fb.nonNullable.group({
    pageNumber: [1],
    pageSize: [10],
    doctorId: [null as number | null]
  });

  constructor() { this.load(); }

  load(): void {
    const v = this.form.getRawValue();
    this.loading.set(true);
    this.svc.getQueue(Number(v.pageNumber), Number(v.pageSize), v.doctorId ? Number(v.doctorId) : undefined).subscribe({
      next: res => {
        this.loading.set(false);
        const list = (res.items ?? res.data ?? (Array.isArray(res) ? res : []) ?? []) as QueuedPrescriptionDto[];
        this.items.set(list);
      },
      error: err => { this.loading.set(false); this.toast.error(err?.error?.error || 'Failed to load queue.'); }
    });
  }
}
