import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BillingService } from '../../core/services/billing.service';
import { AuthService } from '../../core/services/auth.service';
import { PatientService } from '../../core/services/patient.service';
import { Bill, Payment, PaymentMethod, CreateBillRequest } from '../../core/models/billing.model';
import { Patient } from '../../core/models/patient.model';
import { UserRole } from '../../core/models/user.model';

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './billing.component.html'
})
export class BillingComponent implements OnInit {
  private billingService = inject(BillingService);
  private authService = inject(AuthService);
  private patientService = inject(PatientService);
  private fb = inject(FormBuilder);

  bills = signal<Bill[]>([]);
  selectedBill = signal<Bill | null>(null);
  selectedPatient = signal<Patient | null>(null);
  patientLoading = signal(false);
  payments = signal<Payment[]>([]);
  loading = signal(false);
  error = signal('');
  success = signal('');
  showBillForm = signal(false);
  showPaymentForm = signal(false);
  showClaimForm = signal(false);
  formLoading = signal(false);

  currentUser = this.authService.currentUser;
  isFinance = computed(() => this.authService.hasRole(UserRole.Finance_Officer));
  isAdmin = computed(() => this.authService.hasRole(UserRole.Admin));
  isPatient = computed(() => this.authService.hasRole(UserRole.Patient));

  // Payment-method dropdown options (label → numeric value matching backend enum).
  readonly paymentMethods = Object.keys(PaymentMethod)
    .filter(k => isNaN(Number(k)))
    .map(k => ({ label: k, value: PaymentMethod[k as keyof typeof PaymentMethod] as number }));

  billForm = this.fb.group({
    patientID: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    description: ['', Validators.required]
  });

  paymentForm = this.fb.group({
    amount: [0, [Validators.required, Validators.min(0.01)]],
    method: [PaymentMethod.Cash, Validators.required]
  });

  claimForm = this.fb.group({
    insuranceID: ['', Validators.required],
    claimedAmount: [0, [Validators.required, Validators.min(0.01)]]
  });

  ngOnInit(): void {
    this.loadBills();
  }

  loadBills(): void {
    this.loading.set(true);
    const user = this.currentUser();

    if (this.isPatient() && user) {
      this.billingService.getBillsByPatient(user.userId).subscribe({
        next: (b) => { this.bills.set(b); this.loading.set(false); },
        error: (err) => { this.error.set(err?.error?.message || 'Failed.'); this.loading.set(false); }
      });
    } else {
      this.billingService.getBills().subscribe({
        next: (b) => { this.bills.set(b); this.loading.set(false); },
        error: (err) => { this.error.set(err?.error?.message || 'Failed.'); this.loading.set(false); }
      });
    }
  }

  selectBill(bill: Bill): void {
    this.selectedBill.set(bill);
    this.showPaymentForm.set(false);
    this.showClaimForm.set(false);
    this.loadPayments(bill.billID);
    this.loadPatient(bill.patientID);
  }

  loadPatient(patientId: string): void {
    if (this.isPatient()) {
      this.selectedPatient.set(null);
      return;
    }
    this.selectedPatient.set(null);
    this.patientLoading.set(true);
    this.patientService.getById(patientId).subscribe({
      next: (p) => { this.selectedPatient.set(p); this.patientLoading.set(false); },
      error: () => { this.selectedPatient.set(null); this.patientLoading.set(false); }
    });
  }

  isBillFullyPaid(bill: Bill): boolean {
    return bill.paidAmount >= bill.amount;
  }

  loadPayments(billId: string): void {
    this.billingService.getPaymentsByBill(billId).subscribe({
      next: (p) => this.payments.set(p),
      error: () => this.payments.set([])
    });
  }

  createBill(): void {
    if (this.billForm.invalid) return;
    this.formLoading.set(true);
    this.billingService.createBill(this.billForm.value as CreateBillRequest).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.success.set('Bill created.');
        this.showBillForm.set(false);
        this.billForm.reset({ amount: 0 });
        this.loadBills();
      },
      error: (err) => { this.formLoading.set(false); this.error.set(err?.error?.message || 'Failed.'); }
    });
  }

  makePayment(): void {
    const bill = this.selectedBill();
    if (!bill || this.paymentForm.invalid) return;
    this.formLoading.set(true);
    this.billingService.makePayment({
      billID: bill.billID,
      amount: this.paymentForm.get('amount')!.value!,
      method: Number(this.paymentForm.get('method')!.value!) as PaymentMethod
    }).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.success.set('Payment recorded.');
        this.showPaymentForm.set(false);
        this.paymentForm.reset({ amount: 0, method: PaymentMethod.Cash });
        this.loadBills();
        this.loadPayments(bill.billID);
      },
      error: (err) => { this.formLoading.set(false); this.error.set(err?.error?.message || 'Failed.'); }
    });
  }

  submitClaim(): void {
    const bill = this.selectedBill();
    if (!bill || this.claimForm.invalid) return;
    this.formLoading.set(true);
    this.billingService.createClaim({
      billID: bill.billID,
      insuranceID: this.claimForm.get('insuranceID')!.value!,
      claimedAmount: this.claimForm.get('claimedAmount')!.value!
    }).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.success.set('Insurance claim submitted.');
        this.showClaimForm.set(false);
        this.claimForm.reset({ claimedAmount: 0 });
      },
      error: (err) => { this.formLoading.set(false); this.error.set(err?.error?.message || 'Failed.'); }
    });
  }

  // Backend may return method as the enum name ("Cash") or its numeric value (1).
  // Always return the readable string label.
  getPaymentMethodLabel(method: PaymentMethod | number | string): string {
    if (typeof method === 'string' && isNaN(Number(method))) {
      // Already a label like "Cash" / "Card" / "UPI"
      return method;
    }
    const numeric = typeof method === 'string' ? Number(method) : method;
    return PaymentMethod[numeric as number] ?? String(method);
  }

  getBillStatusClass(status: string): string {
    const map: Record<string, string> = {
      Draft:     'bg-slate-700/50 text-slate-400 ring-slate-600/40',
      Issued:    'bg-blue-500/15 text-blue-400 ring-blue-500/30',
      Pending:   'bg-yellow-500/15 text-yellow-400 ring-yellow-500/30',
      Paid:      'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
      Partial:   'bg-orange-500/15 text-orange-400 ring-orange-500/30',
      Overdue:   'bg-red-500/15 text-red-400 ring-red-500/30',
      Cancelled: 'bg-red-500/10 text-red-500 ring-red-500/20'
    };
    return map[status] || 'bg-slate-700/50 text-slate-400 ring-slate-600/40';
  }
}
