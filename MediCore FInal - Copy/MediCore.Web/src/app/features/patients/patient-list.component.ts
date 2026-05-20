import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { PatientService } from './patient.service';
import { PatientResponse } from './patient.models';
import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/auth/auth.models';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-patient-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="d-flex align-items-center mb-3">
      <h2 class="page-title mb-0">Patients</h2>
      <a routerLink="/patients/register" class="btn btn-primary ms-auto">
        <i class="bi bi-plus-lg me-1"></i>Register patient
      </a>
    </div>

    <div class="card shadow-sm mb-3">
      <div class="card-body">
        <form [formGroup]="form" class="row g-2 align-items-end">
          <div class="col-md-7">
            <label class="form-label">Search</label>
            <input type="text" class="form-control"
                   formControlName="search"
                   placeholder="Patient ID, name, or insurance ID">
          </div>
          <div class="col-md-2">
            <label class="form-label">Page size</label>
            <select class="form-select" formControlName="pageSize">
              <option [ngValue]="5">5</option>
              <option [ngValue]="10">10</option>
              <option [ngValue]="20">20</option>
              <option [ngValue]="50">50</option>
            </select>
          </div>
          <div class="col-md-3 text-end">
            <button type="button" class="btn btn-outline-secondary" (click)="reload()">
              <i class="bi bi-arrow-clockwise me-1"></i>Refresh
            </button>
          </div>
        </form>
      </div>
    </div>

    @if (loading()) {
      <div class="text-center py-5"><span class="spinner-border"></span></div>
    } @else {
      <div class="card shadow-sm">
        <div class="table-responsive">
          <table class="table table-hover mb-0">
            <thead class="table-light">
              <tr>
                <th>ID</th><th>Name</th><th>DOB</th><th>Gender</th>
                <th>Address</th><th>Insurance</th>
                @if (showActions()) { <th class="text-end">Actions</th> }
              </tr>
            </thead>
            <tbody>
              @for (p of rows(); track p.patientID) {
                <tr>
                  <td>{{ p.patientID }}</td>
                  <td>{{ p.name }}</td>
                  <td>{{ p.dob }}</td>
                  <td>{{ p.gender }}</td>
                  <td class="text-truncate" style="max-width: 280px;" [title]="p.address">{{ p.address }}</td>
                  <td>
                    @if (p.insuranceID) { #{{ p.insuranceID }} } @else { <span class="text-muted">—</span> }
                  </td>
                  @if (showActions()) {
                    <td class="text-end text-nowrap">
                      @if (canAddEmr()) {
                        <a [routerLink]="['/emr']"
                           [queryParams]="{ patientId: p.patientID }"
                           class="btn btn-sm btn-outline-success me-2"
                           title="Add EMR">
                          <i class="bi bi-file-medical"></i>
                        </a>
                      }
                      @if (isAdmin()) {
                        <a [routerLink]="['/patients', p.patientID, 'documents']"
                           class="btn btn-sm btn-outline-primary me-2"
                           title="Documents">
                          <i class="bi bi-folder2-open"></i>
                        </a>
                        <button class="btn btn-sm btn-outline-danger"
                                (click)="remove(p)"
                                [disabled]="deletingId() === p.patientID"
                                title="Soft delete">
                          @if (deletingId() === p.patientID) {
                            <span class="spinner-border spinner-border-sm"></span>
                          } @else {
                            <i class="bi bi-trash"></i>
                          }
                        </button>
                      }
                    </td>
                  }
                </tr>
              } @empty {
                <tr>
                  <td [attr.colspan]="showActions() ? 7 : 6" class="text-center text-muted py-4">
                    No patients match the search.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (totalCount() > 0) {
          <div class="card-footer d-flex align-items-center">
            <small class="text-muted">
              Showing {{ rangeStart() }}–{{ rangeEnd() }} of {{ totalCount() }}
            </small>
            <nav class="ms-auto" aria-label="Patient pagination">
              <ul class="pagination pagination-sm mb-0">
                <li class="page-item" [class.disabled]="page() === 1">
                  <button class="page-link" (click)="goTo(page() - 1)">Prev</button>
                </li>
                @for (n of pages(); track n) {
                  <li class="page-item" [class.active]="n === page()">
                    <button class="page-link" (click)="goTo(n)">{{ n }}</button>
                  </li>
                }
                <li class="page-item" [class.disabled]="page() === totalPages()">
                  <button class="page-link" (click)="goTo(page() + 1)">Next</button>
                </li>
              </ul>
            </nav>
          </div>
        }
      </div>
    }
  `
})
export class PatientListComponent {
  private fb = inject(FormBuilder);
  private svc = inject(PatientService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);

  loading = signal(false);
  deletingId = signal<number | null>(null);
  rows = signal<PatientResponse[]>([]);
  totalCount = signal(0);
  page = signal(1);

  form = this.fb.nonNullable.group({
    search: [''],
    pageSize: [10]
  });

  totalPages = computed(() => {
    const total = this.totalCount();
    const ps = Number(this.form.value.pageSize) || 10;
    return Math.max(1, Math.ceil(total / ps));
  });

  pages = computed(() => {
    const tp = this.totalPages();
    const cur = this.page();
    const start = Math.max(1, cur - 2);
    const end = Math.min(tp, start + 4);
    const list: number[] = [];
    for (let i = start; i <= end; i++) list.push(i);
    return list;
  });

  rangeStart = computed(() => {
    const ps = Number(this.form.value.pageSize) || 10;
    return this.totalCount() === 0 ? 0 : (this.page() - 1) * ps + 1;
  });

  rangeEnd = computed(() => {
    const ps = Number(this.form.value.pageSize) || 10;
    return Math.min(this.totalCount(), this.page() * ps);
  });

  isAdmin(): boolean { return this.auth.hasRole(Role.Admin); }
  canAddEmr(): boolean { return this.auth.hasRole([Role.Admin, Role.Doctor]); }
  showActions(): boolean { return this.isAdmin() || this.canAddEmr(); }

  constructor() {
    this.load();
    this.form.controls.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(() => { this.page.set(1); this.load(); });
    this.form.controls.pageSize.valueChanges.subscribe(() => { this.page.set(1); this.load(); });
  }

  reload(): void { this.load(); }

  goTo(n: number): void {
    if (n < 1 || n > this.totalPages() || n === this.page()) return;
    this.page.set(n);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const v = this.form.getRawValue();
    this.svc.search({
      search: v.search || undefined,
      page: this.page(),
      pageSize: Number(v.pageSize) || 10
    }).subscribe({
      next: res => {
        this.rows.set(res.data ?? []);
        this.totalCount.set(res.totalCount ?? 0);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.rows.set([]);
        this.totalCount.set(0);
        this.toast.error(err?.error?.error || 'Failed to load patients.');
      }
    });
  }

  remove(p: PatientResponse): void {
    if (!confirm(`Soft-delete patient "${p.name}" (#${p.patientID})?`)) return;
    this.deletingId.set(p.patientID);
    this.svc.delete(p.patientID).subscribe({
      next: r => {
        this.deletingId.set(null);
        this.toast.success(r.message || `Patient #${p.patientID} deactivated.`);
        this.load();
      },
      error: err => {
        this.deletingId.set(null);
        const msg = err?.error?.error || err?.error?.message || 'Delete failed.';
        this.toast.error(msg);
      }
    });
  }
}
