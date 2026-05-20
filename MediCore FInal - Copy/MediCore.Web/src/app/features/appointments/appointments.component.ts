import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppointmentService, DoctorAppointment, ScheduleSlot } from './appointment.service';
import { ToastService } from '../../shared/toast/toast.service';
import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/auth/auth.models';

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h2 class="page-title">Appointments</h2>

    <div class="row g-4">
      <div class="col-lg-6">
        <div class="card shadow-sm">
          <div class="card-body">
            <h5 class="card-title">Find available slots</h5>
            <form [formGroup]="searchForm" (ngSubmit)="search()" class="row g-2">
              <div class="col-md-5">
                <label class="form-label">Doctor ID</label>
                <input type="number" class="form-control" formControlName="doctorId">
              </div>
              <div class="col-md-5">
                <label class="form-label">Date</label>
                <input type="date" class="form-control" formControlName="date">
              </div>
              <div class="col-md-2 d-flex align-items-end">
                <button class="btn btn-primary w-100" type="submit" [disabled]="searchForm.invalid">Search</button>
              </div>
            </form>

            @if (slots().length > 0) {
              <h6 class="mt-4">Available slots</h6>
              <div class="d-flex flex-wrap gap-2">
                @for (s of slots(); track s.scheduleID) {
                  <button class="btn"
                          [class.btn-outline-success]="s.availability && selectedSlot()?.scheduleID !== s.scheduleID"
                          [class.btn-success]="s.availability && selectedSlot()?.scheduleID === s.scheduleID"
                          [class.btn-outline-secondary]="!s.availability"
                          [disabled]="!s.availability"
                          (click)="selectSlot(s)">
                    {{ s.timeSlot }}
                  </button>
                }
              </div>
            } @else if (searched()) {
              <div class="alert alert-warning mt-3 mb-0">No slots returned for that doctor / date.</div>
            }
          </div>
        </div>
      </div>

      <div class="col-lg-6">
        <div class="card shadow-sm">
          <div class="card-body">
            <h5 class="card-title">Book appointment</h5>
            <form [formGroup]="bookForm" class="mb-2">
              <label class="form-label">Patient ID</label>
              <input type="number" class="form-control" formControlName="patientId">
              <div class="form-text">
                Required for Admins (book on behalf of any patient). Patients can leave this — the API uses the logged-in account.
              </div>
            </form>
            <p class="text-muted small mb-2">
              Selected: {{ selectedSlot()?.doctorName || 'no slot' }}
              {{ selectedSlot() ? '(' + selectedSlot()!.date + ' @ ' + selectedSlot()!.timeSlot + ')' : '' }}
            </p>
            <button class="btn btn-success"
                    [disabled]="!selectedSlot() || bookForm.invalid || booking()"
                    (click)="book()">
              @if (booking()) { <span class="spinner-border spinner-border-sm me-2"></span> }
              Book this slot
            </button>
          </div>
        </div>

        <div class="card shadow-sm mt-4">
          <div class="card-body">
            <h5 class="card-title">Manage existing appointment</h5>
            <form [formGroup]="manageForm" class="row g-2">
              <div class="col-md-4">
                <label class="form-label">Appointment ID</label>
                <input type="number" class="form-control" formControlName="id">
              </div>
              <div class="col-md-4">
                <label class="form-label">New date</label>
                <input type="date" class="form-control" formControlName="newDate">
              </div>
              <div class="col-md-4">
                <label class="form-label">New time</label>
                <input type="time" class="form-control" formControlName="newTime">
              </div>
            </form>
            <div class="mt-3 d-flex gap-2">
              <button class="btn btn-outline-warning" (click)="reschedule()" [disabled]="manageForm.invalid">
                <i class="bi bi-arrow-repeat me-1"></i>Reschedule
              </button>
              <button class="btn btn-outline-danger" (click)="cancel()" [disabled]="!manageForm.value.id">
                <i class="bi bi-x-circle me-1"></i>Cancel
              </button>
            </div>
          </div>
        </div>
      </div>

      @if (canViewDoctorList()) {
        <div class="col-12">
          <div class="card shadow-sm">
            <div class="card-body">
              <div class="d-flex align-items-center mb-3">
                <h5 class="card-title mb-0">Doctor's appointments</h5>
                <form [formGroup]="doctorForm" class="d-flex ms-auto gap-2 align-items-end mb-0">
                  <div>
                    <label class="form-label small">Doctor ID</label>
                    <input type="number" class="form-control form-control-sm"
                           style="width: 140px;"
                           formControlName="doctorId"
                           [readOnly]="lockedToDoctor()">
                  </div>
                  <button type="button" class="btn btn-sm btn-primary"
                          (click)="loadDoctorAppointments()"
                          [disabled]="doctorForm.invalid || loadingDoctor()">
                    @if (loadingDoctor()) {
                      <span class="spinner-border spinner-border-sm me-1"></span>
                    } @else {
                      <i class="bi bi-search me-1"></i>
                    }
                    Load
                  </button>
                </form>
              </div>

              @if (doctorAppointments().length === 0 && doctorLoaded()) {
                <div class="alert alert-info mb-0">No appointments found for that doctor.</div>
              } @else if (doctorAppointments().length > 0) {
                <div class="table-responsive">
                  <table class="table table-sm align-middle mb-0">
                    <thead class="table-light">
                      <tr>
                        <th>Appt #</th><th>Date</th><th>Time</th>
                        <th>Patient</th><th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (a of doctorAppointments(); track a.appointmentID) {
                        <tr>
                          <td>{{ a.appointmentID }}</td>
                          <td>{{ a.date }}</td>
                          <td>{{ a.time }}</td>
                          <td>
                            {{ a.patientName || ('#' + a.patientID) }}
                            @if (a.patientName) { <small class="text-muted">(#{{ a.patientID }})</small> }
                          </td>
                          <td>
                            <span class="badge"
                                  [class.bg-success]="a.status === 'Completed'"
                                  [class.bg-primary]="a.status === 'Scheduled'"
                                  [class.bg-warning]="a.status === 'Ongoing'"
                                  [class.bg-secondary]="a.status === 'Cancelled'">
                              {{ a.status }}
                            </span>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AppointmentsComponent {
  private fb = inject(FormBuilder);
  private svc = inject(AppointmentService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  slots = signal<ScheduleSlot[]>([]);
  selectedSlot = signal<ScheduleSlot | null>(null);
  searched = signal(false);
  booking = signal(false);

  loadingDoctor = signal(false);
  doctorLoaded = signal(false);
  doctorAppointments = signal<DoctorAppointment[]>([]);

  searchForm = this.fb.nonNullable.group({
    doctorId: [1, [Validators.required, Validators.min(1)]],
    date: [new Date().toISOString().slice(0, 10), Validators.required]
  });

  bookForm = this.fb.nonNullable.group({
    patientId: [this.auth.user()?.userId ?? 0, [Validators.required, Validators.min(1)]]
  });

  manageForm = this.fb.nonNullable.group({
    id: [0, [Validators.required, Validators.min(1)]],
    newDate: ['', Validators.required],
    newTime: ['', Validators.required]
  });

  doctorForm = this.fb.nonNullable.group({
    doctorId: [
      this.auth.hasRole(Role.Doctor) ? (this.auth.user()?.userId ?? 0) : 0,
      [Validators.required, Validators.min(1)]
    ]
  });

  canViewDoctorList(): boolean {
    return this.auth.hasRole([Role.Admin, Role.Doctor]);
  }

  // Doctors are pinned to their own ID — backend rejects cross-doctor queries.
  lockedToDoctor(): boolean {
    return this.auth.hasRole(Role.Doctor) && !this.auth.hasRole(Role.Admin);
  }

  loadDoctorAppointments(): void {
    if (this.doctorForm.invalid) return;
    const id = Number(this.doctorForm.value.doctorId);
    this.loadingDoctor.set(true);
    this.svc.getByDoctor(id).subscribe({
      next: list => {
        this.doctorAppointments.set(list);
        this.doctorLoaded.set(true);
        this.loadingDoctor.set(false);
      },
      error: err => {
        this.loadingDoctor.set(false);
        this.doctorAppointments.set([]);
        this.doctorLoaded.set(true);
        const msg = err?.error?.error || (typeof err?.error === 'string' ? err.error : '') || 'Failed to load doctor appointments.';
        this.toast.error(msg);
      }
    });
  }

  search(): void {
    const v = this.searchForm.getRawValue();
    this.svc.getFreeSlots(Number(v.doctorId), v.date).subscribe({
      next: list => { this.slots.set(list); this.searched.set(true); this.selectedSlot.set(null); },
      error: err => this.toast.error(typeof err?.error === 'string' ? err.error : 'Failed to fetch slots.')
    });
  }

  selectSlot(s: ScheduleSlot): void { this.selectedSlot.set(s); }

  book(): void {
    const slot = this.selectedSlot();
    if (!slot || this.bookForm.invalid) return;
    this.booking.set(true);
    this.svc.book({
      patientID: Number(this.bookForm.value.patientId),
      doctorID: slot.doctorId,
      date: slot.date,
      time: slot.timeSlot,
      idempotencyKey: crypto.randomUUID()
    }).subscribe({
      next: res => {
        this.booking.set(false);
        this.toast.success(`Appointment #${res.appointmentID} booked (${res.status}).`);
        this.search();
      },
      error: err => {
        this.booking.set(false);
        this.toast.error(typeof err?.error === 'string' ? err.error : 'Booking failed.');
      }
    });
  }

  reschedule(): void {
    const v = this.manageForm.getRawValue();
    this.svc.reschedule(Number(v.id), { newDate: v.newDate, newTime: v.newTime }).subscribe({
      next: r => this.toast.success(r.message || 'Reschedule submitted.'),
      error: err => this.toast.error(err?.error?.message || 'Reschedule failed.')
    });
  }

  cancel(): void {
    const id = Number(this.manageForm.value.id);
    if (!id) return;
    this.svc.cancel(id).subscribe({
      next: r => this.toast.success(r.message),
      error: err => this.toast.error(err?.error?.error || 'Cancel failed.')
    });
  }
}
