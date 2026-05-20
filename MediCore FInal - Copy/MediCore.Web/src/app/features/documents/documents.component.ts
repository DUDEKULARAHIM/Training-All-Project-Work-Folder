import { Component, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PatientDocumentService } from './document.service';
import { DOC_TYPES, DocumentDetails } from './document.models';
import { ToastService } from '../../shared/toast/toast.service';
import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/auth/auth.models';

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="d-flex align-items-center mb-3">
      <h2 class="page-title mb-0">Patient documents</h2>
      <a routerLink="/patients" class="btn btn-link ms-auto">
        <i class="bi bi-arrow-left me-1"></i>Back to patients
      </a>
    </div>

    <div class="row g-4">
      <div class="col-lg-5">
        <div class="card shadow-sm">
          <div class="card-body">
            <h5 class="card-title">Upload document</h5>
            <form [formGroup]="form" (ngSubmit)="upload()">
              <div class="mb-3">
                <label class="form-label">Patient ID</label>
                <input type="number" class="form-control" formControlName="patientId">
              </div>

              <div class="mb-3">
                <label class="form-label">Document type</label>
                <select class="form-select" formControlName="docType">
                  @for (t of docTypes; track t) { <option [value]="t">{{ t }}</option> }
                </select>
              </div>

              <div class="mb-3">
                <label class="form-label">File</label>
                <input type="file" class="form-control" (change)="onFileChange($event)">
                @if (file()) {
                  <small class="text-muted">{{ file()!.name }} ({{ (file()!.size / 1024) | number:'1.0-0' }} KB)</small>
                }
              </div>

              <button class="btn btn-primary" [disabled]="form.invalid || !file() || uploading()">
                @if (uploading()) { <span class="spinner-border spinner-border-sm me-2"></span> }
                Upload
              </button>
            </form>
          </div>
        </div>
      </div>

      <div class="col-lg-7">
        <div class="card shadow-sm">
          <div class="card-body">
            <div class="d-flex align-items-center mb-3">
              <h5 class="card-title mb-0">Documents</h5>
              <div class="ms-auto d-flex gap-2">
                <button class="btn btn-sm btn-outline-secondary" (click)="reload()" [disabled]="!form.value.patientId">
                  <i class="bi bi-arrow-clockwise me-1"></i>Refresh
                </button>
                <button class="btn btn-sm btn-outline-primary"
                        (click)="downloadAll()"
                        [disabled]="!form.value.patientId || downloading()">
                  @if (downloading()) {
                    <span class="spinner-border spinner-border-sm me-1"></span>
                  } @else {
                    <i class="bi bi-download me-1"></i>
                  }
                  Download all
                </button>
              </div>
            </div>

            @if (loading()) {
              <div class="text-center py-3"><span class="spinner-border"></span></div>
            } @else if (docs().length === 0) {
              <div class="alert alert-info mb-0">
                No documents uploaded yet for this patient. Upload one on the left, then refresh.
              </div>
            } @else {
              <div class="table-responsive">
                <table class="table table-sm align-middle mb-0">
                  <thead class="table-light">
                    <tr>
                      <th>ID</th><th>Type</th><th>File</th><th>Uploaded</th>
                      <th>Status</th>
                      @if (isAdmin()) { <th class="text-end">Verify</th> }
                    </tr>
                  </thead>
                  <tbody>
                    @for (d of docs(); track d.patientDocumentID) {
                      <tr>
                        <td>{{ d.patientDocumentID }}</td>
                        <td><span class="badge bg-secondary">{{ d.docType }}</span></td>
                        <td>
                          <a [href]="d.fileUri" target="_blank" rel="noopener">
                            <i class="bi bi-link-45deg"></i> view
                          </a>
                        </td>
                        <td>{{ d.uploadedDate | date: 'short' }}</td>
                        <td>
                          @if (d.verificationStatus) {
                            <span class="badge bg-success">Verified</span>
                          } @else {
                            <span class="badge bg-warning text-dark">Pending</span>
                          }
                        </td>
                        @if (isAdmin()) {
                          <td class="text-end">
                            <button class="btn btn-sm btn-outline-success"
                                    [disabled]="d.verificationStatus || verifyingId() === d.patientDocumentID"
                                    (click)="verify(d)">
                              @if (verifyingId() === d.patientDocumentID) {
                                <span class="spinner-border spinner-border-sm"></span>
                              } @else {
                                <i class="bi bi-check2-circle me-1"></i>Verify
                              }
                            </button>
                          </td>
                        }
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
export class DocumentsComponent {
  private fb = inject(FormBuilder);
  private svc = inject(PatientDocumentService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  // Optional patient ID from the route (/patients/:id/documents)
  patientId = input<string | undefined>();

  docTypes = DOC_TYPES;
  uploading = signal(false);
  loading = signal(false);
  downloading = signal(false);
  verifyingId = signal<number | null>(null);
  docs = signal<DocumentDetails[]>([]);
  file = signal<File | null>(null);

  form = this.fb.nonNullable.group({
    patientId: [0, [Validators.required, Validators.min(1)]],
    docType: ['IDCard', Validators.required]
  });

  isAdmin(): boolean { return this.auth.hasRole(Role.Admin); }

  constructor() {
    queueMicrotask(() => {
      const fromRoute = Number(this.patientId());
      if (fromRoute && !Number.isNaN(fromRoute)) {
        this.form.patchValue({ patientId: fromRoute });
        this.reload();
      }
    });
  }

  onFileChange(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    this.file.set(input.files && input.files[0] ? input.files[0] : null);
  }

  upload(): void {
    const f = this.file();
    if (this.form.invalid || !f) return;
    const v = this.form.getRawValue();
    this.uploading.set(true);
    this.svc.upload(Number(v.patientId), f, v.docType).subscribe({
      next: r => {
        this.uploading.set(false);
        this.toast.success(r.message || `Document #${r.documentId} uploaded.`);
        this.file.set(null);
        this.reload();
      },
      error: err => {
        this.uploading.set(false);
        this.toast.error(extractMessage(err) || 'Upload failed.');
      }
    });
  }

  reload(): void {
    const id = Number(this.form.value.patientId);
    if (!id) return;
    this.loading.set(true);
    this.svc.list(id).subscribe({
      next: list => { this.docs.set(list ?? []); this.loading.set(false); },
      error: err => {
        this.loading.set(false);
        this.docs.set([]);
        if (err?.status === 404) {
          this.toast.info('No documents found for this patient.');
        } else {
          this.toast.error(extractMessage(err) || 'Failed to load documents.');
        }
      }
    });
  }

  verify(doc: DocumentDetails): void {
    this.verifyingId.set(doc.patientDocumentID);
    this.svc.verify(doc.patientID, doc.patientDocumentID).subscribe({
      next: updated => {
        this.verifyingId.set(null);
        this.toast.success(`Document #${updated.patientDocumentID} verified.`);
        this.reload();
      },
      error: err => {
        this.verifyingId.set(null);
        this.toast.error(extractMessage(err) || 'Verification failed.');
      }
    });
  }

  downloadAll(): void {
    const id = Number(this.form.value.patientId);
    if (!id) return;
    this.downloading.set(true);
    this.svc.download(id).subscribe({
      next: res => {
        this.downloading.set(false);
        const blob = res.body;
        if (!blob) { this.toast.error('Empty file.'); return; }
        const fileName = parseFileName(res.headers.get('content-disposition')) || `patient-${id}-documents`;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = fileName; a.click();
        URL.revokeObjectURL(url);
      },
      error: err => {
        this.downloading.set(false);
        this.toast.error(extractMessage(err) || 'Download failed.');
      }
    });
  }
}

function extractMessage(err: unknown): string {
  const e = err as { error?: unknown; status?: number };
  if (typeof e?.error === 'string') return e.error;
  const body = e?.error as { error?: string; message?: string; Message?: string } | undefined;
  return body?.error || body?.message || body?.Message || '';
}

function parseFileName(disposition: string | null): string | null {
  if (!disposition) return null;
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  return match ? decodeURIComponent(match[1]) : null;
}
