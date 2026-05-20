import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PharmacyService } from '../../core/services/pharmacy.service';
import { AuthService } from '../../core/services/auth.service';
import {
  Medicine, Dispense,
  MedicineType, MedicineStatus,
  CreateMedicineRequest, CreateDispenseRequest
} from '../../core/models/pharmacy.model';
import { UserRole } from '../../core/models/user.model';

@Component({
  selector: 'app-pharmacy',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './pharmacy.component.html'
})
export class PharmacyComponent implements OnInit {
  private pharmacyService = inject(PharmacyService);
  private authService     = inject(AuthService);
  private fb              = inject(FormBuilder);

  // ── Role gates ─────────────────────────────────────────────────────────────
  isPharmacist = computed(() => this.authService.hasRole(UserRole.Pharmacist));
  isDoctor     = computed(() => this.authService.hasRole(UserRole.Doctor));
  isAdmin      = computed(() => this.authService.hasRole(UserRole.Admin));

  // ── State ──────────────────────────────────────────────────────────────────
  medicines = signal<Medicine[]>([]);
  dispenses = signal<Dispense[]>([]);
  loading   = signal(false);
  dispensesLoading = signal(false);
  error     = signal('');
  success   = signal('');
  activeTab = signal<'medicines' | 'dispenses'>('medicines');

  showMedForm       = signal(false);
  showDispenseForm  = signal(false);
  showLookupForm    = signal(false);
  showStockForm     = signal<string | null>(null);
  showStatusForm    = signal<string | null>(null);
  formLoading       = signal(false);

  // Filters
  medSearch       = signal('');
  medStatusFilter = signal<'All' | 'Active' | 'Inactive' | 'OutOfStock' | 'Expired'>('All');
  dispenseSearch  = signal('');

  // Prescription lookup result
  lookupResult    = signal<Dispense | null>(null);
  lookupError     = signal('');
  lookupLoading   = signal(false);

  // ── Dropdown options (label → numeric value mirrors backend enums) ────────
  readonly medicineTypeOptions: { label: string; value: number }[] = [
    { label: 'Tablet',    value: MedicineType.Tablet    },
    { label: 'Capsule',   value: MedicineType.Capsule   },
    { label: 'Syrup',     value: MedicineType.Syrup     },
    { label: 'Injection', value: MedicineType.Injection },
    { label: 'Cream',     value: MedicineType.Cream     },
    { label: 'Drops',     value: MedicineType.Drops     },
  ];

  readonly medicineStatusOptions: { label: string; value: number }[] = [
    { label: 'Active',      value: MedicineStatus.Active     },
    { label: 'Inactive',    value: MedicineStatus.Inactive   },
    { label: 'OutOfStock',  value: MedicineStatus.OutOfStock },
    { label: 'Expired',     value: MedicineStatus.Expired    },
  ];

  // ── Forms ──────────────────────────────────────────────────────────────────
  medForm = this.fb.group({
    name:       ['', Validators.required],
    type:       [MedicineType.Tablet, Validators.required],
    stock:      [0, [Validators.required, Validators.min(0)]],
    expiryDate: ['', Validators.required]
  });

  dispenseForm = this.fb.group({
    prescriptionID: ['', Validators.required],
    medicineID:     ['', Validators.required],
    quantity:       [1, [Validators.required, Validators.min(1)]]
  });

  stockForm = this.fb.group({
    quantity: [1, [Validators.required, Validators.min(1)]]
  });

  statusForm = this.fb.group({
    status: [MedicineStatus.Active, Validators.required]
  });

  lookupForm = this.fb.group({
    prescriptionID: ['', Validators.required]
  });

  // ── Derived stats ──────────────────────────────────────────────────────────
  totalMedicines    = computed(() => this.medicines().length);
  activeMedicines   = computed(() => this.medicines().filter(m => m.status === 'Active').length);
  outOfStockMedicines = computed(() => this.medicines().filter(m => m.status === 'OutOfStock' || m.stock === 0).length);
  expiredMedicines  = computed(() => this.medicines().filter(m => m.status === 'Expired' || this.isExpired(m.expiryDate)).length);
  lowStockMedicines = computed(() => this.medicines().filter(m => m.stock > 0 && m.stock < 10).length);
  totalDispenses    = computed(() => this.dispenses().length);

  filteredMedicines = computed(() => {
    const q = this.medSearch().toLowerCase().trim();
    const status = this.medStatusFilter();
    return this.medicines()
      .filter(m => status === 'All' ? true : m.status === status)
      .filter(m => !q ? true : m.name.toLowerCase().includes(q) || (m.type ?? '').toLowerCase().includes(q));
  });

  filteredDispenses = computed(() => {
    const q = this.dispenseSearch().toLowerCase().trim();
    if (!q) return this.dispenses();
    return this.dispenses().filter(d =>
      (d.prescriptionID ?? '').toLowerCase().includes(q)
      || (d.medicineName ?? '').toLowerCase().includes(q)
      || (d.pharmacistID ?? '').toLowerCase().includes(q)
    );
  });

  // Medicines that the pharmacist can dispense (Active and in stock)
  dispensableMedicines = computed(() =>
    this.medicines().filter(m => m.status === 'Active' && m.stock > 0 && !this.isExpired(m.expiryDate))
  );

  // ── Lifecycle ──────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.loadMedicines();
    if (this.canSeeDispenses()) this.loadDispenses();
  }

  canSeeDispenses(): boolean {
    return this.isPharmacist() || this.isAdmin();
  }

  loadMedicines(): void {
    this.loading.set(true);
    this.pharmacyService.getMedicines().subscribe({
      next: m => { this.medicines.set(m); this.loading.set(false); },
      error: err => { this.loading.set(false); this.toastError(err, 'Failed to load medicines.'); }
    });
  }

  loadDispenses(): void {
    this.dispensesLoading.set(true);
    this.pharmacyService.getDispenses().subscribe({
      next: d => { this.dispenses.set(d); this.dispensesLoading.set(false); },
      error: err => { this.dispensesLoading.set(false); this.toastError(err, 'Failed to load dispenses.'); }
    });
  }

  switchTab(tab: 'medicines' | 'dispenses'): void {
    this.activeTab.set(tab);
    if (tab === 'dispenses' && this.dispenses().length === 0 && this.canSeeDispenses()) {
      this.loadDispenses();
    }
  }

  // ── Doctor: add new medicine ───────────────────────────────────────────────
  createMedicine(): void {
    if (this.medForm.invalid) return;
    this.formLoading.set(true);

    const v = this.medForm.value;
    const req: CreateMedicineRequest = {
      name:       v.name!,
      type:       Number(v.type) as MedicineType,
      stock:      Number(v.stock) || 0,
      expiryDate: v.expiryDate!
    };

    this.pharmacyService.createMedicine(req).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.toastSuccess('Medicine added.');
        this.showMedForm.set(false);
        this.medForm.reset({ type: MedicineType.Tablet, stock: 0 });
        this.loadMedicines();
      },
      error: err => { this.formLoading.set(false); this.toastError(err, 'Failed to add medicine.'); }
    });
  }

  // ── Pharmacist: add stock (additive) ───────────────────────────────────────
  openStockForm(med: Medicine): void {
    this.showStockForm.set(med.medicineID);
    this.stockForm.reset({ quantity: 1 });
  }

  saveStock(medicineId: string): void {
    if (this.stockForm.invalid) return;
    this.formLoading.set(true);
    const qty = Number(this.stockForm.get('quantity')!.value);

    this.pharmacyService.updateStock(medicineId, { quantity: qty }).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.toastSuccess(`Added ${qty} unit(s) to stock.`);
        this.showStockForm.set(null);
        this.loadMedicines();
      },
      error: err => { this.formLoading.set(false); this.toastError(err, 'Failed to update stock.'); }
    });
  }

  // ── Admin: change medicine status ──────────────────────────────────────────
  openStatusForm(med: Medicine): void {
    this.showStatusForm.set(med.medicineID);
    const current = this.medicineStatusOptions.find(o => o.label === med.status)?.value ?? MedicineStatus.Active;
    this.statusForm.reset({ status: current });
  }

  saveStatus(medicineId: string): void {
    if (this.statusForm.invalid) return;
    this.formLoading.set(true);
    const status = Number(this.statusForm.get('status')!.value) as MedicineStatus;

    this.pharmacyService.updateMedicineStatus(medicineId, { status }).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.toastSuccess('Status updated.');
        this.showStatusForm.set(null);
        this.loadMedicines();
      },
      error: err => { this.formLoading.set(false); this.toastError(err, 'Failed to update status.'); }
    });
  }

  // ── Pharmacist: dispense medicine ──────────────────────────────────────────
  createDispense(): void {
    if (this.dispenseForm.invalid) return;
    this.formLoading.set(true);

    const v = this.dispenseForm.value;
    const req: CreateDispenseRequest = {
      prescriptionID: v.prescriptionID!,
      medicineID:     v.medicineID!,
      quantity:       Number(v.quantity) || 1
    };

    this.pharmacyService.dispense(req).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.toastSuccess('Medicine dispensed.');
        this.showDispenseForm.set(false);
        this.dispenseForm.reset({ quantity: 1 });
        this.loadMedicines();
        this.loadDispenses();
      },
      error: err => { this.formLoading.set(false); this.toastError(err, 'Failed to dispense.'); }
    });
  }

  // ── Lookup dispense by prescription ID ─────────────────────────────────────
  lookupDispense(): void {
    if (this.lookupForm.invalid) return;
    const presId = this.lookupForm.get('prescriptionID')!.value!.trim();
    if (!presId) return;

    this.lookupLoading.set(true);
    this.lookupResult.set(null);
    this.lookupError.set('');

    this.pharmacyService.getDispenseByPrescription(presId).subscribe({
      next: d => { this.lookupLoading.set(false); this.lookupResult.set(d); },
      error: err => {
        this.lookupLoading.set(false);
        const msg = err?.response?.data?.message ?? err?.message ?? 'No dispense found for that prescription.';
        this.lookupError.set(typeof msg === 'string' ? msg : 'Lookup failed.');
      }
    });
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  private toastSuccess(msg: string): void {
    this.success.set(msg);
    this.error.set('');
    setTimeout(() => this.success.set(''), 3000);
  }

  private toastError(err: any, fallback: string): void {
    const msg = err?.response?.data?.message ?? err?.message ?? fallback;
    this.error.set(typeof msg === 'string' ? msg : fallback);
    setTimeout(() => this.error.set(''), 4000);
  }

  dismissToast(): void { this.success.set(''); this.error.set(''); }

  isExpired(expiryDate: string): boolean {
    if (!expiryDate) return false;
    const expiry = new Date(expiryDate);
    return !isNaN(expiry.getTime()) && expiry.getTime() < Date.now();
  }

  daysUntilExpiry(expiryDate: string): number | null {
    if (!expiryDate) return null;
    const expiry = new Date(expiryDate);
    if (isNaN(expiry.getTime())) return null;
    const ms = expiry.getTime() - Date.now();
    return Math.ceil(ms / (1000 * 60 * 60 * 24));
  }

  getStockBadge(med: Medicine): string {
    if (med.stock === 0) return 'bg-red-500/15 text-red-400 ring-1 ring-red-500/30';
    if (med.stock < 10)  return 'bg-yellow-500/15 text-yellow-400 ring-1 ring-yellow-500/30';
    return 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30';
  }

  getMedStatusClass(status: string): string {
    const map: Record<string, string> = {
      Active:     'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
      Inactive:   'bg-slate-500/15 text-slate-400 ring-slate-500/30',
      OutOfStock: 'bg-red-500/15 text-red-400 ring-red-500/30',
      Expired:    'bg-orange-500/15 text-orange-400 ring-orange-500/30',
    };
    return map[status] || 'bg-slate-700/50 text-slate-400 ring-slate-600/40';
  }

  getDispenseStatusClass(status: string): string {
    const map: Record<string, string> = {
      Pending:   'bg-yellow-500/15 text-yellow-400 ring-yellow-500/30',
      Dispensed: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
      Cancelled: 'bg-red-500/15 text-red-400 ring-red-500/30',
    };
    return map[status] || 'bg-slate-700/50 text-slate-400 ring-slate-600/40';
  }
}
