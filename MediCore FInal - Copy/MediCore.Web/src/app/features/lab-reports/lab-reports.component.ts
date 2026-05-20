import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LabReportService, LabReportSummary } from './lab-report.service';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-lab-reports',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Lab reports</h2>

    <div class="row g-4">
      <div class="col-lg-5">
        <div class="card shadow-sm">
          <div class="card-body">
            <h5 class="card-title">Attach lab report</h5>
            <form [formGroup]="attachForm" (ngSubmit)="attach()">
              <div class="mb-3">
                <label class="form-label">Lab test ID</label>
                <input type="number" class="form-control" formControlName="labTestID">
              </div>
              <div class="mb-3">
                <label class="form-label">File URI</label>
                <input type="text" class="form-control" formControlName="fileURI"
                       placeholder="https://example.com/report.pdf">
                <div class="form-text">
                  Paste a URL where the report PDF/image is hosted (S3, OneDrive share link, etc.).
                  For testing you can use a sample like
                  <code>https://www.africau.edu/images/default/sample.pdf</code>.
                  <em>The current backend stores the URL only — actual file uploads aren't wired yet.</em>
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label">Notes</label>
                <textarea class="form-control" rows="2" formControlName="notes"></textarea>
              </div>
              <button class="btn btn-primary" [disabled]="attachForm.invalid || saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-2"></span> }
                Attach report
              </button>
            </form>
          </div>
        </div>
      </div>

      <div class="col-lg-7">
        <div class="card shadow-sm">
          <div class="card-body">
            <h5 class="card-title">Queued reports</h5>
            <form [formGroup]="queueForm" class="row g-2 align-items-end mb-3">
              <div class="col-md-3">
                <label class="form-label">Page</label>
                <input type="number" min="1" class="form-control" formControlName="pageNumber">
              </div>
              <div class="col-md-3">
                <label class="form-label">Page size</label>
                <input type="number" min="1" class="form-control" formControlName="pageSize">
              </div>
              <div class="col-md-3">
                <label class="form-label">Test ID (optional)</label>
                <input type="number" class="form-control" formControlName="labTestId">
              </div>
              <div class="col-md-3">
                <button type="button" class="btn btn-outline-primary w-100" (click)="loadQueue()">Load queue</button>
              </div>
            </form>

            @if (rows().length === 0) {
              <div class="alert alert-info mb-0">No queued reports.</div>
            } @else {
              <div class="table-responsive">
                <table class="table table-sm mb-0">
                  <thead class="table-light">
                    <tr><th>Report</th><th>Test</th><th>File</th><th>Notes</th><th>Date</th></tr>
                  </thead>
                  <tbody>
                    @for (r of rows(); track r.labReportID) {
                      <tr>
                        <td>#{{ r.labReportID }}</td>
                        <td>#{{ r.labTestID }}</td>
                        <td><a [href]="r.fileURI" target="_blank">view</a></td>
                        <td>{{ r.notes }}</td>
                        <td>{{ r.date }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `
})
export class LabReportsComponent {
  private fb = inject(FormBuilder);
  private svc = inject(LabReportService);
  private toast = inject(ToastService);

  saving = signal(false);
  rows = signal<LabReportSummary[]>([]);

  attachForm = this.fb.nonNullable.group({
    labTestID: [0, [Validators.required, Validators.min(1)]],
    fileURI: ['', Validators.required],
    notes: ['']
  });

  queueForm = this.fb.nonNullable.group({
    pageNumber: [1],
    pageSize: [10],
    labTestId: [null as number | null]
  });

  attach(): void {
    if (this.attachForm.invalid) return;
    this.saving.set(true);
    this.svc.attach(this.attachForm.getRawValue() as never).subscribe({
      next: () => { this.saving.set(false); this.toast.success('Report attached.'); this.attachForm.reset({ labTestID: 0, fileURI: '', notes: '' }); },
      error: err => { this.saving.set(false); this.toast.error(typeof err?.error === 'string' ? err.error : 'Attach failed.'); }
    });
  }

  loadQueue(): void {
    const v = this.queueForm.getRawValue();
    this.svc.queued(Number(v.pageNumber), Number(v.pageSize), v.labTestId ? Number(v.labTestId) : undefined).subscribe({
      next: res => {
        const list = (res.items ?? res.data ?? (Array.isArray(res) ? res : []) ?? []) as LabReportSummary[];
        this.rows.set(list);
      },
      error: err => this.toast.error(typeof err?.error === 'string' ? err.error : 'Failed to load queue.')
    });
  }
}
