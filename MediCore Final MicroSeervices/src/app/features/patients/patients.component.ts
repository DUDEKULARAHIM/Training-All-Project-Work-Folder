import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of } from 'rxjs';

import { PatientService } from '../../core/services/patient.service';
import { Patient, PatientDocument, Gender, UpdatePatientRequest } from '../../core/models/patient.model';
import { AuthService } from '../../core/services/auth.service';
import { UserRole } from '../../core/models/user.model';

@Component({
  selector: 'app-patients',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './patients.component.html'
})
export class PatientsComponent implements OnInit {
  private patientService = inject(PatientService);
  private authService    = inject(AuthService);
  private fb             = inject(FormBuilder);

  patients    = signal<Patient[]>([]);
  documents   = signal<PatientDocument[]>([]);
  loading     = signal(false);
  error       = signal('');
  success     = signal('');

  editingPatient = signal<Patient | null>(null);
  formLoading    = signal(false);

  // Which patient's documents are expanded
  expandedPatientId = signal<string | null>(null);

  isAdmin     = this.authService.hasRole(UserRole.Admin);
  currentUser = this.authService.currentUser;

  readonly genders = Object.values(Gender);

  editForm = this.fb.group({
    dob:         ['', Validators.required],
    gender:      [Gender.Male, Validators.required],
    address:     ['', Validators.required],
    phone:       ['', Validators.required],
    insuranceID: ['']
  });

  ngOnInit(): void {
    this.loadPatients();
    this.loadDocuments();
  }

  loadPatients(): void {
    this.loading.set(true);

    if (this.isAdmin) {
      this.patientService.getAll().subscribe({
        next: patients => { 
          this.patients.set(patients); 
          this.loading.set(false); 
        },
        error: err => {
          this.error.set(err?.response?.data?.message ?? err?.message ?? 'Failed to load patients.');
          this.loading.set(false);
        }
      });
    } else {
      const user = this.currentUser();
      if (user) {
        this.patientService.getById(user.userId).subscribe({
          next: patient => { 
            this.patients.set([patient]); 
            this.loading.set(false); 
          },
          error: err => {
            this.error.set(err?.response?.data?.message ?? err?.message ?? 'Failed to load profile.');
            this.loading.set(false);
          }
        });
      }
    }
  }

  loadDocuments(): void {
    if (this.isAdmin) {
      this.patientService.getDocuments()
        .pipe(catchError(() => of<PatientDocument[]>([])))
        .subscribe(docs => this.documents.set(docs));
    } else {
      const user = this.currentUser();
      if (user) {
        this.patientService.getDocumentsByPatientId(user.userId)
          .pipe(catchError(() => of<PatientDocument[]>([])))
          .subscribe(docs => this.documents.set(docs));
      }
    }
  }

  // Returns documents belonging to a specific patient (filters cached signal)
  docsForPatient(patientId: string): PatientDocument[] {
    return this.documents().filter(d => d.patientId === patientId);
  }

  toggleDocs(patientId: string): void {
    this.expandedPatientId.set(
      this.expandedPatientId() === patientId ? null : patientId
    );
  }

  startEdit(patient: Patient): void {
    this.editingPatient.set(patient);
    this.editForm.patchValue({
      dob:         patient.dob,
      gender:      patient.gender,
      address:     patient.address,
      phone:       patient.phone,
      insuranceID: patient.insuranceID ?? ''
    });
  }

  cancelEdit(): void {
    this.editingPatient.set(null);
  }

  saveEdit(): void {
    const patient = this.editingPatient();
    if (!patient || this.editForm.invalid) return;

    this.formLoading.set(true);
    this.patientService.update(patient.patientID, this.editForm.value as UpdatePatientRequest).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.success.set('Patient updated successfully.');
        this.editingPatient.set(null);
        this.loadPatients();
        setTimeout(() => this.success.set(''), 3000);
      },
      error: err => {
        this.formLoading.set(false);
        this.error.set(err?.response?.data?.message ?? err?.message ?? 'Update failed.');
      }
    });
  }

  deletePatient(patientId: string): void {
    if (!confirm('Delete this patient record?')) return;
    this.patientService.delete(patientId).subscribe({
      next: () => { this.success.set('Patient deleted.'); this.loadPatients(); setTimeout(() => this.success.set(''), 3000); },
      error: err => this.error.set(err?.response?.data?.message ?? err?.message ?? 'Delete failed.')
    });
  }

  deleteDocument(documentId: string): void {
    if (!confirm('Delete this document?')) return;
    this.patientService.deleteDocument(documentId).subscribe({
      next: () => { this.success.set('Document deleted.'); this.loadDocuments(); setTimeout(() => this.success.set(''), 3000); },
      error: err => this.error.set(err?.response?.data?.message ?? err?.message ?? 'Failed to delete document.')
    });
  }

  docTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      ID: 'ID Document', Insurance: 'Insurance', MedicalHistory: 'Medical History', Other: 'Other'
    };
    return labels[type] ?? type;
  }

  patientInitials(patient: Patient): string {
    const source = (patient.name || patient.email || patient.patientID || '').trim();
    if (!source) return '??';
    const parts = source.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return source.substring(0, 2).toUpperCase();
  }
}
