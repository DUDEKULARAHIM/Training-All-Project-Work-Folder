import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { PatientService } from '../../core/services/patient.service';
import { UserRole } from '../../core/models/user.model';
import { Patient, PatientDocument, Gender, UpdatePatientRequest } from '../../core/models/patient.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html'
})
export class ProfileComponent implements OnInit {
  private authService   = inject(AuthService);
  private userService   = inject(UserService);
  private patientSvc    = inject(PatientService);
  private fb            = inject(FormBuilder);

  currentUser = this.authService.currentUser;
  isPatient   = computed(() => this.authService.hasRole(UserRole.Patient));

  loading = signal(false);
  success = signal('');
  error   = signal('');

  form = this.fb.group({
    userName: ['', Validators.required],
    email:    ['', [Validators.required, Validators.email]]
  });

  // ── Patient-specific state ────────────────────────────────────────────────
  patientDetail  = signal<Patient | null>(null);
  patientDocs    = signal<PatientDocument[]>([]);
  patientLoading = signal(false);
  patientError   = signal('');
  editingProfile = signal(false);
  formLoading    = signal(false);

  readonly genders = Object.values(Gender);

  editForm = this.fb.group({
    dob:         ['', Validators.required],
    gender:      [Gender.Male, Validators.required],
    address:     ['', Validators.required],
    phone:       ['', Validators.required],
    insuranceID: ['']
  });

  ngOnInit(): void {
    const user = this.currentUser();
    if (user) {
      this.form.patchValue({ userName: user.userName, email: user.email });
    }

    if (this.isPatient()) {
      this.loadPatientData();
    }
  }

  loadPatientData(): void {
    const user = this.currentUser();
    if (!user) return;

    this.patientLoading.set(true);
    this.patientError.set('');

    forkJoin({
      profile: this.patientSvc.getById(user.userId).pipe(
        catchError(err => {
          const msg = err?.response?.data?.message ?? err?.response?.data?.title ?? err?.message ?? 'Failed to load profile.';
          this.patientError.set(msg);
          return of<Patient | null>(null);
        })
      ),
      docs: this.patientSvc.getDocumentsByPatientId(user.userId).pipe(
        catchError(() => of<PatientDocument[]>([]))
      )
    }).subscribe(({ profile, docs }) => {
      this.patientLoading.set(false);
      this.patientDetail.set(profile);
      this.patientDocs.set(docs);
    });
  }

  startPatientEdit(): void {
    const p = this.patientDetail();
    if (!p) return;
    this.editForm.patchValue({
      dob:         p.dob,
      gender:      p.gender,
      address:     p.address,
      phone:       p.phone,
      insuranceID: p.insuranceID ?? ''
    });
    this.editingProfile.set(true);
  }

  cancelPatientEdit(): void {
    this.editingProfile.set(false);
  }

  savePatientEdit(): void {
    const p = this.patientDetail();
    if (!p || this.editForm.invalid) return;

    this.formLoading.set(true);
    this.patientSvc.update(p.patientID, this.editForm.value as UpdatePatientRequest).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.editingProfile.set(false);
        this.success.set('Profile updated successfully.');
        this.loadPatientData();
        setTimeout(() => this.success.set(''), 3000);
      },
      error: err => {
        this.formLoading.set(false);
        this.error.set(err?.response?.data?.message ?? err?.message ?? 'Update failed.');
      }
    });
  }

  docTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      ID: 'ID Document', Insurance: 'Insurance', MedicalHistory: 'Medical History', Other: 'Other'
    };
    return labels[type] ?? type;
  }

  docTypeColor(type: string): string {
    const map: Record<string, string> = {
      ID:             'bg-blue-500/15 text-blue-400 ring-blue-500/30',
      Insurance:      'bg-violet-500/15 text-violet-400 ring-violet-500/30',
      MedicalHistory: 'bg-amber-500/15 text-amber-400 ring-amber-500/30',
      Other:          'bg-slate-500/15 text-slate-400 ring-slate-500/30',
    };
    return map[type] ?? map['Other'];
  }

  submit(): void {
    if (this.form.invalid) return;
    const user = this.currentUser();
    if (!user) return;

    this.loading.set(true);
    this.success.set('');
    this.error.set('');

    this.userService.update(user.userId, this.form.value as any).subscribe({
      next: () => {
        this.loading.set(false);
        this.success.set('Profile updated successfully.');
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'Update failed.');
      }
    });
  }
}
