import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LabService } from '../../core/services/lab.service';
import { AuthService } from '../../core/services/auth.service';
import { LabTest, LabReport, LabTestType, LabTestStatus, CreateLabTestRequest, CreateLabReportRequest, LAB_TEST_TYPE_OPTIONS, labTestTypeLabel, labTestStatusLabel, normalizeLabTestStatus } from '../../core/models/lab.model';
import { UserRole } from '../../core/models/user.model';

@Component({
  selector: 'app-lab',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './lab.component.html'
})
export class LabComponent implements OnInit {
  private labService = inject(LabService);
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);

  tests = signal<LabTest[]>([]);
  selectedTest = signal<LabTest | null>(null);
  selectedReport = signal<LabReport | null>(null);
  loading = signal(false);
  error = signal('');
  success = signal('');
  showCreateForm = signal(false);
  showReportForm = signal(false);
  showAcceptForm = signal(false);
  formLoading = signal(false);
  confirmationPopUp = signal(false);

  currentUser = this.authService.currentUser;
  isDoctor = computed(() => this.authService.hasRole(UserRole.Doctor));
  isLabTech = computed(() => this.authService.hasRole(UserRole.Lab_Technician));
  isAdmin = computed(() => this.authService.hasRole(UserRole.Admin));
  isPatient = computed(() => this.authService.hasRole(UserRole.Patient));

  // Expose the enum so the template can compare against named members.
  readonly LabTestStatus = LabTestStatus;
  readonly testTypes = LAB_TEST_TYPE_OPTIONS;

  labTestTypeLabel = labTestTypeLabel;
  labTestStatusLabel = labTestStatusLabel;

  createForm = this.fb.group({
    patientID: ['', Validators.required],
    type: [LabTestType.BloodTest, Validators.required]
  });

  assignForm = this.fb.group({
    technicianID: ['', Validators.required]
  });

  reportForm = this.fb.group({
    notes: ['']
  });

  patientSearchId = signal('');

  ngOnInit(): void {
    this.loadTests();
  }

  loadTests(): void {
    this.loading.set(true);
    const user = this.currentUser();

    if (this.isPatient() && user) {
      this.labService.getTestsByPatient(user.userId).subscribe({
        next: (t) => { this.tests.set(t); this.loading.set(false); },
        error: (err) => { this.error.set(err?.error?.message || 'Failed.'); this.loading.set(false); }
      });
    }
    else if(this.isLabTech() && user){
      this.labService.getTestsByTechnician(user.userId).subscribe({
        next: (t)=> {this.tests.set(t); this.loading.set(false);},
        error: (err)=>{ this.error.set(err?.error?.message || 'Failed.'); this.loading.set(false);}
      })
    }
    else {
      this.labService.getTests().subscribe({
        next: (t) => { this.tests.set(t); this.loading.set(false); },
        error: (err) => { this.error.set(err?.error?.message || 'Failed.'); this.loading.set(false); }
      });
    }
  }

  selectTest(test: LabTest): void {
    this.selectedTest.set(test);
    this.showReportForm.set(false);
    this.showAcceptForm.set(false);
    // The backend already includes the report on the test; fall back to a fetch only if it's missing.
    if (test.report) {
      this.selectedReport.set(test.report);
    } else {
      this.selectedReport.set(null);
      if (this.normalizeStatus(test.status) === LabTestStatus.Completed) {
        this.labService.getReport(test.testID).subscribe({
          next: (r) => this.selectedReport.set(r),
          error: () => this.selectedReport.set(null)
        });
      }
    }
  }

  loadReport(testId: string): void {
    this.labService.getReport(testId).subscribe({
      next: (r) => this.selectedReport.set(r),
      error: () => this.selectedReport.set(null)
    });
  }

  createTest(): void {
    if (this.createForm.invalid) return;
    this.formLoading.set(true);
    this.labService.createTest(this.createForm.value as CreateLabTestRequest).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.success.set('Lab test ordered.');
        this.showCreateForm.set(false);
        this.createForm.reset({ type: LabTestType.BloodTest });
        this.loadTests();
      },
      error: (err) => { this.formLoading.set(false); this.error.set(err?.error?.message || 'Failed.'); }
    });
  }
  
  assignTechnician(): void {
    const test = this.selectedTest();
    if (!test || this.assignForm.invalid) return;
    this.formLoading.set(true);
    this.labService.assignTechnician(test.testID, { technicianID: this.assignForm.get('technicianID')!.value! }).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.success.set('Technician assigned.');
        this.showAcceptForm.set(false);
        this.loadTests();
      },
      error: (err) => { this.formLoading.set(false); this.error.set(err?.error?.message || 'Failed.'); }
    });
  }

  updateStatus(testId: string, status: LabTestStatus): void {
    this.labService.updateStatus(testId, {status}).subscribe({
      next: () => { 
        this.success.set('Status updated.'); 
        this.loadTests(); 
        this.confirmationPopUp.set(false);
      },
      error: (err) => this.error.set(err?.error?.message || 'Failed.')
    });
  }

  selectedFile: File | null = null;
  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) this.selectedFile = file;
  }

  uploadReport(): void {
    const test = this.selectedTest();
    if (!test || !this.selectedFile || this.reportForm.invalid) return;

    this.formLoading.set(true);

    const reportData: CreateLabReportRequest = {
      file: this.selectedFile.name,
      notes: this.reportForm.get('notes')?.value || ''
    };

    this.labService.uploadReport(test.testID, reportData).subscribe({
      next: (report) => {
        this.formLoading.set(false);
        this.success.set('Report uploaded successfully.');
        this.showReportForm.set(false);
        this.reportForm.reset();
        this.selectedFile = null;
        this.selectedReport.set(report);
        this.selectedTest.set({ ...test, report });
        this.loadTests();
      },
      error: (err: any) => {
        this.formLoading.set(false);
        this.error.set(err?.response?.data?.message || err?.error?.message || 'Failed to upload report.');
      }
    });
  }

  getStatusClass(status: LabTestStatus | number | string): string {
    const map: Record<LabTestStatus, string> = {
      [LabTestStatus.Requested]:  'bg-yellow-500/15 text-yellow-400 ring-yellow-500/30',
      [LabTestStatus.InProgress]: 'bg-blue-500/15 text-blue-400 ring-blue-500/30',
      [LabTestStatus.Completed]:  'bg-purple-500/15 text-purple-400 ring-purple-500/30',
      [LabTestStatus.Cancelled]:  'bg-red-500/15 text-red-400 ring-red-500/30'
    };
    const normalized = this.normalizeStatus(status);
    return map[normalized] || 'bg-slate-700/50 text-slate-400 ring-slate-600/40';
  }

  normalizeStatus(status: LabTestStatus | number | string): LabTestStatus {
    return normalizeLabTestStatus(status) ?? LabTestStatus.Requested;
  }

  hasReport(test: LabTest | null): boolean {
    return !!test?.report;
  }
}
