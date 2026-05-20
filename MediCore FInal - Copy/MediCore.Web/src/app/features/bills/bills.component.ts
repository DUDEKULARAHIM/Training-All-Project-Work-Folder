import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BillService, BillSummary } from './bill.service';
import { ToastService } from '../../shared/toast/toast.service';
import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/auth/auth.models';

@Component({
  selector: 'app-bills',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Bills</h2>

    @if (canCreate()) {
      <div class="card shadow-sm mb-4">
        <div class="card-body">
          <h5 class="card-title">Create bill</h5>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <div class="row">
              <div class="col-md-4 mb-3">
                <label class="form-label">Patient ID</label>
                <input type="number" class="form-control" formControlName="patientID">
              </div>
              <div class="col-md-4 mb-3">
                <label class="form-label">Date</label>
                <input type="date" class="form-control" formControlName="date">
              </div>
              <div class="col-md-4 mb-3 d-flex align-items-end">
                <div class="form-check">
                  <input class="form-check-input" type="checkbox" formControlName="status" id="bStatus">
                  <label class="form-check-label" for="bStatus">Paid</label>
                </div>
              </div>
            </div>

            <div class="d-flex justify-content-between align-items-center mb-2">
              <h6 class="mb-0">Bill items</h6>
              <button type="button" class="btn btn-sm btn-outline-primary" (click)="addItem()">
                <i class="bi bi-plus-lg"></i> Add item
              </button>
            </div>

            <div formArrayName="billItems">
              @for (item of items.controls; track $index; let i = $index) {
                <div class="row g-2 mb-2 align-items-end" [formGroupName]="i">
                  <div class="col-md-7">
                    <label class="form-label small">Item name</label>
                    <input type="text" class="form-control" formControlName="itemName">
                  </div>
                  <div class="col-md-3">
                    <label class="form-label small">Rate</label>
                    <input type="number" step="0.01" class="form-control" formControlName="rate">
                  </div>
                  <div class="col-md-2">
                    <button type="button" class="btn btn-outline-danger w-100" (click)="removeItem(i)" [disabled]="items.length === 1">
                      <i class="bi bi-trash"></i>
                    </button>
                  </div>
                </div>
              }
            </div>

            <div class="d-flex justify-content-between align-items-center mt-3">
              <strong>Total: {{ total() | currency }}</strong>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-2"></span> }
                Create bill
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <div class="card shadow-sm">
      <div class="card-body">
        <div class="d-flex align-items-center mb-3">
          <h5 class="card-title mb-0">View patient bills</h5>
          <form [formGroup]="lookupForm" class="d-flex ms-auto gap-2 align-items-end">
            <div>
              <label class="form-label small">Patient ID</label>
              <input type="number" class="form-control form-control-sm" style="width: 140px;"
                     formControlName="patientId">
            </div>
            <button type="button" class="btn btn-sm btn-primary"
                    (click)="loadBills()"
                    [disabled]="lookupForm.invalid || loading()">
              @if (loading()) {
                <span class="spinner-border spinner-border-sm me-1"></span>
              } @else {
                <i class="bi bi-search me-1"></i>
              }
              Load
            </button>
          </form>
        </div>

        @if (!loaded()) {
          <div class="alert alert-secondary mb-0">
            Enter a patient ID and click <strong>Load</strong> to see all their bills.
          </div>
        } @else if (bills().length === 0) {
          <div class="alert alert-info mb-0">No bills found for that patient.</div>
        } @else {
          <div class="d-flex justify-content-between align-items-center mb-3">
            <span class="text-muted">{{ bills().length }} bill{{ bills().length === 1 ? '' : 's' }}</span>
            <strong>Total billed: {{ grandTotal() | currency }}</strong>
          </div>

          <div class="accordion" id="billsAccordion">
            @for (b of bills(); track b.billID; let idx = $index) {
              <div class="accordion-item">
                <h2 class="accordion-header">
                  <button class="accordion-button" type="button"
                          [class.collapsed]="openId() !== b.billID"
                          (click)="toggle(b.billID)">
                    <div class="d-flex w-100 justify-content-between align-items-center pe-3">
                      <span>
                        <strong>Bill #{{ b.billID }}</strong>
                        <small class="text-muted ms-2">{{ b.date | date: 'mediumDate' }}</small>
                      </span>
                      <span>
                        @if (b.status) {
                          <span class="badge bg-success me-2">Paid</span>
                        } @else {
                          <span class="badge bg-warning text-dark me-2">Unpaid</span>
                        }
                        <strong>{{ b.amount | currency }}</strong>
                      </span>
                    </div>
                  </button>
                </h2>
                <div class="accordion-collapse collapse" [class.show]="openId() === b.billID">
                  <div class="accordion-body">
                    @if (b.billItems.length === 0) {
                      <em class="text-muted">No line items.</em>
                    } @else {
                      <table class="table table-sm mb-0">
                        <thead class="table-light">
                          <tr><th>Item</th><th class="text-end">Rate</th></tr>
                        </thead>
                        <tbody>
                          @for (i of b.billItems; track i.billItemID) {
                            <tr>
                              <td>{{ i.itemName }}</td>
                              <td class="text-end">{{ i.rate | currency }}</td>
                            </tr>
                          }
                          <tr class="table-light">
                            <th>Total</th>
                            <th class="text-end">{{ b.amount | currency }}</th>
                          </tr>
                        </tbody>
                      </table>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `
})
export class BillsComponent {
  private fb = inject(FormBuilder);
  private svc = inject(BillService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  saving = signal(false);
  loading = signal(false);
  total = signal(0);
  bills = signal<BillSummary[]>([]);
  loaded = signal(false);
  openId = signal<number | null>(null);

  grandTotal = computed(() =>
    this.bills().reduce((acc, b) => acc + Number(b.amount || 0), 0)
  );

  form = this.fb.nonNullable.group({
    patientID: [0, [Validators.required, Validators.min(1)]],
    date: [new Date().toISOString().slice(0, 10), Validators.required],
    status: [false],
    billItems: this.fb.array([this.newItem()])
  });

  lookupForm = this.fb.nonNullable.group({
    patientId: [0, [Validators.required, Validators.min(1)]]
  });

  get items(): FormArray<FormGroup> {
    return this.form.get('billItems') as FormArray<FormGroup>;
  }

  constructor() {
    this.recomputeTotal();
    this.form.valueChanges.subscribe(() => this.recomputeTotal());
  }

  canCreate(): boolean {
    return this.auth.hasRole([Role.Admin, Role.Finance_Officer]);
  }

  private recomputeTotal(): void {
    const sum = this.items.controls.reduce((acc, c) => acc + Number(c.value.rate || 0), 0);
    this.total.set(sum);
  }

  newItem(): FormGroup {
    return this.fb.group({
      itemName: ['', Validators.required],
      rate: [0, [Validators.required, Validators.min(0)]]
    });
  }

  addItem(): void { this.items.push(this.newItem()); }
  removeItem(i: number): void { if (this.items.length > 1) this.items.removeAt(i); }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.svc.create({
      patientID: Number(v.patientID),
      date: new Date(v.date).toISOString(),
      status: v.status,
      billItems: v.billItems as never
    }).subscribe({
      next: r => {
        this.saving.set(false);
        this.toast.success(r.message || `Bill #${r.billID} created.`);
        // Auto-prefill the lookup with the patient we just billed and refresh.
        this.lookupForm.patchValue({ patientId: Number(v.patientID) });
        this.loadBills();
        this.reset();
      },
      error: err => {
        this.saving.set(false);
        const msg = err?.error?.error || (typeof err?.error === 'string' ? err.error : '') || 'Create bill failed.';
        this.toast.error(msg);
      }
    });
  }

  loadBills(): void {
    if (this.lookupForm.invalid) return;
    const id = Number(this.lookupForm.value.patientId);
    this.loading.set(true);
    this.svc.getByPatient(id).subscribe({
      next: list => {
        this.bills.set(list);
        this.loading.set(false);
        this.loaded.set(true);
        this.openId.set(list[0]?.billID ?? null);
      },
      error: err => {
        this.loading.set(false);
        this.bills.set([]);
        this.loaded.set(true);
        const msg = err?.error?.error || 'Failed to load bills.';
        this.toast.error(msg);
      }
    });
  }

  toggle(id: number): void {
    this.openId.update(cur => cur === id ? null : id);
  }

  private reset(): void {
    this.form.reset({ patientID: 0, date: new Date().toISOString().slice(0, 10), status: false });
    this.items.clear();
    this.items.push(this.newItem());
    this.recomputeTotal();
  }
}
