import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { MedicineService } from './medicine.service';
import { Medicine } from './medicine.models';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-medicines',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="d-flex align-items-center mb-3">
      <h2 class="page-title mb-0">Medicines & inventory</h2>
      <button class="btn btn-primary ms-auto" (click)="openCreate()">
        <i class="bi bi-plus-lg me-1"></i>Add medicine
      </button>
    </div>

    <div class="card shadow-sm mb-3">
      <div class="card-body">
        <form [formGroup]="filters" class="row g-2 align-items-end">
          <div class="col-md-7">
            <label class="form-label">Search</label>
            <input type="text" class="form-control"
                   formControlName="search" placeholder="Name or type">
          </div>
          <div class="col-md-3 d-flex align-items-end">
            <div class="form-check">
              <input class="form-check-input" type="checkbox"
                     formControlName="activeOnly" id="activeOnly">
              <label class="form-check-label" for="activeOnly">Active only</label>
            </div>
          </div>
          <div class="col-md-2 text-end">
            <button type="button" class="btn btn-outline-warning"
                    (click)="loadLowStock()" title="Show only low-stock items">
              <i class="bi bi-exclamation-triangle me-1"></i>Low stock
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
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>ID</th><th>Name</th><th>Type</th>
                <th class="text-end">Stock</th>
                <th>Expiry</th><th>Status</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (m of rows(); track m.medicineID) {
                <tr [class.table-warning]="m.isLowStock"
                    [class.table-danger]="m.isExpired">
                  <td>{{ m.medicineID }}</td>
                  <td>{{ m.name }}</td>
                  <td>{{ m.type }}</td>
                  <td class="text-end">
                    <span class="me-1">{{ m.stock }}</span>
                    @if (m.isLowStock && !m.isExpired) {
                      <span class="badge bg-warning text-dark">Low</span>
                    }
                  </td>
                  <td>
                    {{ m.expiryDate | date: 'yyyy-MM-dd' }}
                    @if (m.isExpired) { <span class="badge bg-danger ms-1">Expired</span> }
                  </td>
                  <td>
                    @if (m.status) {
                      <span class="badge bg-success">Active</span>
                    } @else {
                      <span class="badge bg-secondary">Inactive</span>
                    }
                  </td>
                  <td class="text-end text-nowrap">
                    <button class="btn btn-sm btn-outline-success me-1"
                            (click)="adjust(m, 1)"
                            [disabled]="busyId() === m.medicineID"
                            title="Add 1 unit">
                      <i class="bi bi-plus"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-warning me-2"
                            (click)="adjust(m, -1)"
                            [disabled]="busyId() === m.medicineID || m.stock <= 0"
                            title="Remove 1 unit">
                      <i class="bi bi-dash"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-primary me-1"
                            (click)="openEdit(m)"
                            title="Edit">
                      <i class="bi bi-pencil"></i>
                    </button>
                    @if (m.status) {
                      <button class="btn btn-sm btn-outline-danger"
                              (click)="deactivate(m)"
                              [disabled]="busyId() === m.medicineID"
                              title="Deactivate">
                        <i class="bi bi-trash"></i>
                      </button>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="text-center text-muted py-4">
                    No medicines found.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }

    @if (editing()) {
      <div class="modal d-block" tabindex="-1" style="background: rgba(0,0,0,0.4);">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">
                {{ editing()!.medicineID ? 'Edit medicine #' + editing()!.medicineID : 'Add medicine' }}
              </h5>
              <button type="button" class="btn-close" (click)="closeEdit()"></button>
            </div>
            <div class="modal-body">
              <form [formGroup]="form">
                <div class="mb-3">
                  <label class="form-label">Name</label>
                  <input type="text" class="form-control" formControlName="name">
                </div>
                <div class="mb-3">
                  <label class="form-label">Type</label>
                  <input type="text" class="form-control" formControlName="type"
                         placeholder="e.g. Tablet, Syrup, Injection">
                </div>
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Stock</label>
                    <input type="number" min="0" class="form-control" formControlName="stock">
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Expiry date</label>
                    <input type="date" class="form-control" formControlName="expiryDate">
                  </div>
                </div>
                <div class="form-check">
                  <input class="form-check-input" type="checkbox" formControlName="status" id="medStatus">
                  <label class="form-check-label" for="medStatus">Active</label>
                </div>
              </form>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="closeEdit()">Cancel</button>
              <button class="btn btn-primary" (click)="save()"
                      [disabled]="form.invalid || saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-2"></span> }
                Save
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class MedicinesComponent {
  private fb = inject(FormBuilder);
  private svc = inject(MedicineService);
  private toast = inject(ToastService);

  loading = signal(false);
  saving = signal(false);
  rows = signal<Medicine[]>([]);
  editing = signal<Medicine | null>(null);
  busyId = signal<number | null>(null);

  filters = this.fb.nonNullable.group({
    search: [''],
    activeOnly: [false]
  });

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    type: ['', [Validators.required, Validators.maxLength(60)]],
    stock: [0, [Validators.required, Validators.min(0)]],
    expiryDate: [futureDateString(), Validators.required],
    status: [true]
  });

  constructor() {
    this.load();
    this.filters.controls.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(() => this.load());
    this.filters.controls.activeOnly.valueChanges.subscribe(() => this.load());
  }

  load(): void {
    this.loading.set(true);
    const v = this.filters.getRawValue();
    this.svc.list(v.search || undefined, v.activeOnly).subscribe({
      next: list => { this.rows.set(list); this.loading.set(false); },
      error: err  => { this.loading.set(false); this.toast.error(err?.error?.error || 'Failed to load medicines.'); }
    });
  }

  loadLowStock(): void {
    this.loading.set(true);
    this.svc.lowStock(5).subscribe({
      next: list => { this.rows.set(list); this.loading.set(false); this.toast.info(`${list.length} item(s) at or below the low-stock threshold (5).`); },
      error: err  => { this.loading.set(false); this.toast.error(err?.error?.error || 'Failed to load low-stock items.'); }
    });
  }

  openCreate(): void {
    this.form.reset({
      name: '', type: '', stock: 0, expiryDate: futureDateString(), status: true
    });
    this.editing.set({ medicineID: 0 } as Medicine);
  }

  openEdit(m: Medicine): void {
    this.form.setValue({
      name: m.name,
      type: m.type,
      stock: m.stock,
      expiryDate: m.expiryDate?.slice(0, 10),
      status: m.status
    });
    this.editing.set(m);
  }

  closeEdit(): void { this.editing.set(null); }

  save(): void {
    const target = this.editing();
    if (!target || this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    const payload = {
      name: v.name,
      type: v.type,
      stock: Number(v.stock),
      expiryDate: new Date(v.expiryDate).toISOString(),
      status: v.status
    };
    const obs = target.medicineID
      ? this.svc.update(target.medicineID, payload)
      : this.svc.create(payload);
    obs.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(target.medicineID ? 'Medicine updated.' : 'Medicine added.');
        this.closeEdit();
        this.load();
      },
      error: err => {
        this.saving.set(false);
        this.toast.error(err?.error?.error || 'Save failed.');
      }
    });
  }

  adjust(m: Medicine, delta: number): void {
    this.busyId.set(m.medicineID);
    this.svc.adjustStock(m.medicineID, delta).subscribe({
      next: updated => {
        this.busyId.set(null);
        this.rows.update(list => list.map(x => x.medicineID === updated.medicineID ? updated : x));
      },
      error: err => {
        this.busyId.set(null);
        this.toast.error(err?.error?.error || 'Stock adjustment failed.');
      }
    });
  }

  deactivate(m: Medicine): void {
    if (!confirm(`Deactivate medicine "${m.name}"? It will no longer appear in active lists or be dispensable.`)) return;
    this.busyId.set(m.medicineID);
    this.svc.deactivate(m.medicineID).subscribe({
      next: () => { this.busyId.set(null); this.toast.success('Medicine deactivated.'); this.load(); },
      error: err => {
        this.busyId.set(null);
        this.toast.error(err?.error?.error || 'Deactivate failed.');
      }
    });
  }
}

function futureDateString(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}
