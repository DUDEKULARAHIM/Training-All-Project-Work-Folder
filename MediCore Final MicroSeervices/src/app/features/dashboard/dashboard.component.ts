import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { forkJoin, catchError, of } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { UserRole, User } from '../../core/models/user.model';
import { AppointmentService } from '../../core/services/appointment.service';
import { LabService } from '../../core/services/lab.service';
import { BillingService } from '../../core/services/billing.service';
import { PharmacyService } from '../../core/services/pharmacy.service';
import { PatientService } from '../../core/services/patient.service';
import { UserService } from '../../core/services/user.service';

import { Appointment, AppointmentStatus, Schedule, ScheduleStatus } from '../../core/models/appointment.model';
import { LabTest, LabTestStatus } from '../../core/models/lab.model';
import { Bill, BillStatus } from '../../core/models/billing.model';
import { Medicine, Dispense } from '../../core/models/pharmacy.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, CurrencyPipe],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit {
  private auth        = inject(AuthService);
  private router      = inject(Router);
  private apptSvc     = inject(AppointmentService);
  private labSvc      = inject(LabService);
  private billingSvc  = inject(BillingService);
  private pharmacySvc = inject(PharmacyService);
  private patientSvc  = inject(PatientService);
  private userSvc     = inject(UserService);

  currentUser   = this.auth.currentUser;
  readonly UserRole = UserRole;

  // Raw data
  appointments  = signal<Appointment[]>([]);
  labTests      = signal<LabTest[]>([]);
  bills         = signal<Bill[]>([]);
  medicines     = signal<Medicine[]>([]);
  dispenses     = signal<Dispense[]>([]);
  totalPatients = signal(0);

  today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  });

  // ── Doctor ──────────────────────────────────────────────────────
  pendingAppts     = computed(() => this.appointments().filter(a => a.status === AppointmentStatus.Pending));
  completedAppts   = computed(() => this.appointments().filter(a => a.status === AppointmentStatus.Completed));
  pendingLabOrders = computed(() => this.labTests().filter(t => t.status === LabTestStatus.Requested));

  // ── Patient ─────────────────────────────────────────────────────
  unpaidBills     = computed(() => this.bills().filter(b => (b.amount ?? 0) - (b.paidAmount ?? 0) > 0));
  labResultsReady = computed(() => this.labTests().filter(t => !!t.report));
  // Sum across all bills — a patient's contribution counts even on partial / pending bills.
  paidTotal       = computed(() => this.bills().reduce((s, b) => s + (b.paidAmount || 0), 0));

  // ── Lab Technician ──────────────────────────────────────────────
  pendingTests   = computed(() => this.labTests().filter(t => t.status === LabTestStatus.Requested));
  inProgressTests  = computed(() => this.labTests().filter(t => t.status === LabTestStatus.InProgress));
  completedTests = computed(() => this.labTests().filter(t => t.status === LabTestStatus.Completed || !!t.report));

  // ── Pharmacist ──────────────────────────────────────────────────
  // Backend serializes status enums via .ToString(), so the response field is a string name.
  pendingDispenses = computed(() => this.dispenses().filter(d => d.status === 'Pending'));
  dispensedItems   = computed(() => this.dispenses().filter(d => d.status === 'Dispensed'));
  lowStock         = computed(() => this.medicines().filter(m => m.stock < 20 && m.status === 'Active'));
  activeMedicines  = computed(() => this.medicines().filter(m => m.status === 'Active'));

  // ── Finance Officer ─────────────────────────────────────────────
  totalRevenue    = computed(() => this.bills().reduce((s, b) => s + (b.paidAmount || 0), 0));
  overdueBills    = computed(() => this.bills().filter(b => b.status === BillStatus.Overdue));
  pendingBillList = computed(() => this.bills().filter(b => [BillStatus.Pending, BillStatus.Issued].includes(b.status)));
  recentBills     = computed(() => [...this.bills()].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6));

  // ── Book Appointment (Patient) ───────────────────────────────────
  showBooking      = signal(false);
  doctors          = signal<User[]>([]);
  selectedDoctorId = signal('');
  selectedDate     = signal('');
  availableSlots   = signal<Schedule[]>([]);
  selectedSlotId   = signal('');
  bookingNotes     = signal('');
  bookingLoading   = signal(false);
  bookingSlotsLoading = signal(false);
  bookingError     = signal('');
  bookingSuccess   = signal(false);

  readonly todayISO = new Date().toISOString().split('T')[0];

  openBooking(): void {
    this.selectedDoctorId.set('');
    this.selectedDate.set('');
    this.availableSlots.set([]);
    this.selectedSlotId.set('');
    this.bookingNotes.set('');
    this.bookingError.set('');
    this.bookingSuccess.set(false);
    this.showBooking.set(true);
  }

  closeBooking(): void {
    this.showBooking.set(false);
    this.bookingSuccess.set(false);
    this.bookingError.set('');
  }

  onDoctorOrDateChange(): void {
    const doctorId = this.selectedDoctorId();
    const date     = this.selectedDate();
    this.selectedSlotId.set('');
    this.availableSlots.set([]);
    if (!doctorId || !date) return;

    this.bookingSlotsLoading.set(true);
    this.apptSvc.getSchedules(doctorId, date).pipe(catchError(() => of<Schedule[]>([]))).subscribe(slots => {
      this.bookingSlotsLoading.set(false);
      this.availableSlots.set(slots.filter(s =>
        (s.availability === ScheduleStatus.Available)
      ));
    });
  }

  bookAppointment(): void {
    const slot = this.availableSlots().find(s => s.scheduleID === this.selectedSlotId());
    if (!slot) {
      this.bookingError.set('Please select an available time slot.');
      return;
    }
    this.bookingLoading.set(true);
    this.bookingError.set('');

    this.apptSvc.book({
      doctorID: slot.doctorID,
      date:     slot.date,
      time:     slot.timeSlot,
      notes:    this.bookingNotes() || undefined
    }).subscribe({
      next: (appt) => {
        this.bookingLoading.set(false);
        this.bookingSuccess.set(true);
        this.appointments.update(list => [appt, ...list]);
        setTimeout(() => this.closeBooking(), 2500);
      },
      error: (err) => {
        this.bookingLoading.set(false);
        const msg = err?.response?.data?.message ?? err?.response?.data?.title ?? err?.message;
        this.bookingError.set(typeof msg === 'string' ? msg : 'Booking failed. Please try again.');
      }
    });
  }

  ngOnInit(): void {
    const role = this.currentUser()?.role;

    // Admin has a dedicated route
    if (role === UserRole.Admin) {
      this.router.navigate(['/admin']);
      return;
    }

    if (role === UserRole.Doctor) {
      forkJoin({
        appts:    this.apptSvc.getAll().pipe(catchError(() => of<Appointment[]>([]))),
        patients: this.patientSvc.getAll().pipe(catchError(() => of([]))),
        tests:    this.labSvc.getTests().pipe(catchError(() => of<LabTest[]>([])))
      }).subscribe(({ appts, patients, tests }) => {
        this.appointments.set(appts);
        this.totalPatients.set(patients.length);
        this.labTests.set(tests);
      });
    }

    if (role === UserRole.Nurse) {
      forkJoin({
        appts:    this.apptSvc.getAll().pipe(catchError(() => of<Appointment[]>([]))),
        patients: this.patientSvc.getAll().pipe(catchError(() => of([])))
      }).subscribe(({ appts, patients }) => {
        this.appointments.set(appts);
        this.totalPatients.set(patients.length);
      });
    }

    if (role === UserRole.Patient) {
      const user = this.currentUser();
      // Patients need their own bills via getBillsByPatient — getBills() is for admin/finance.
      const bills$ = user
        ? this.billingSvc.getBillsByPatient(user.userId).pipe(catchError(() => of<Bill[]>([])))
        : of<Bill[]>([]);
      forkJoin({
        appts:   this.apptSvc.getAll().pipe(catchError(() => of<Appointment[]>([]))),
        bills:   bills$,
        tests:   this.labSvc.getTests().pipe(catchError(() => of<LabTest[]>([]))),
        doctors: this.userSvc.getAllDoctors().pipe(catchError(() => of<User[]>([])))
      }).subscribe(({ appts, bills, tests, doctors }) => {
        this.appointments.set(appts);
        this.bills.set(bills);
        this.labTests.set(tests);
        this.doctors.set(doctors);
      });
    }

    if (role === UserRole.Lab_Technician) {
      const user = this.currentUser();
      if (!user) return;

      this.labSvc.getTestsByTechnician(user.userId)
        .pipe(catchError(() => of<LabTest[]>([])))
        .subscribe(tests => {
          this.labTests.set(tests);
        });
    }

    if (role === UserRole.Pharmacist) {
      forkJoin({
        medicines: this.pharmacySvc.getMedicines().pipe(catchError(() => of<Medicine[]>([]))),
        dispenses: this.pharmacySvc.getDispenses().pipe(catchError(() => of<Dispense[]>([])))
      }).subscribe(({ medicines, dispenses }) => {
        this.medicines.set(medicines);
        this.dispenses.set(dispenses);
      });
    }

    if (role === UserRole.Finance_Officer) {
      this.billingSvc.getBills().pipe(catchError(() => of<Bill[]>([]))).subscribe(bills => {
        this.bills.set(bills);
      });
    }
  }

  apptStatusClass(s: AppointmentStatus): string {
    const m: Record<string, string> = {
      [AppointmentStatus.Pending]:     'bg-amber-500/15 text-amber-400',
      [AppointmentStatus.Completed]:   'bg-green-500/15 text-green-400',
      [AppointmentStatus.Cancelled]:   'bg-red-500/15 text-red-400',
      [AppointmentStatus.Rescheduled]: 'bg-blue-500/15 text-blue-400',
    };
    return m[s] ?? 'bg-slate-500/15 text-slate-400';
  }

  labStatusClass(s: LabTestStatus): string {
    const m: Record<string, string> = {
      [LabTestStatus.Requested]: 'bg-amber-500/15 text-amber-400',
      [LabTestStatus.InProgress]:  'bg-blue-500/15 text-blue-400',
      [LabTestStatus.Completed]: 'bg-green-500/15 text-green-400',
      [LabTestStatus.Cancelled]: 'bg-red-500/15 text-red-400',
    };
    return m[s] ?? 'bg-slate-500/15 text-slate-400';
  }

  billStatusClass(s: BillStatus): string {
    const m: Record<string, string> = {
      [BillStatus.Paid]:      'bg-green-500/15 text-green-400',
      [BillStatus.Pending]:   'bg-amber-500/15 text-amber-400',
      [BillStatus.Issued]:    'bg-blue-500/15 text-blue-400',
      [BillStatus.Overdue]:   'bg-red-500/15 text-red-400',
      [BillStatus.Partial]:   'bg-orange-500/15 text-orange-400',
      [BillStatus.Draft]:     'bg-slate-500/15 text-slate-400',
      [BillStatus.Cancelled]: 'bg-slate-500/15 text-slate-400',
    };
    return m[s] ?? 'bg-slate-500/15 text-slate-400';
  }

  shortId(id: string): string {
    return id ? '#' + id.substring(0, 8).toUpperCase() : '—';
  }
}
