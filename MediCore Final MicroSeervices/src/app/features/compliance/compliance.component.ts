import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ComplianceService } from '../../core/services/compliance.service';
import {
  ComplianceRecord, Audit,
  ComplianceType, ComplianceResult, AuditStatus,
  CreateComplianceRecordRequest, CreateAuditRequest
} from '../../core/models/compliance.model';

@Component({
  selector: 'app-compliance',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './compliance.component.html'
})
export class ComplianceComponent implements OnInit {
  private complianceService = inject(ComplianceService);
  private fb = inject(FormBuilder);

  records = signal<ComplianceRecord[]>([]);
  audits = signal<Audit[]>([]);
  loading = signal(false);
  auditsLoading = signal(false);
  error = signal('');
  success = signal('');
  activeTab = signal<'records' | 'audits'>('records');
  showRecordForm = signal(false);
  showAuditForm = signal(false);
  formLoading = signal(false);

  patientFilter = signal('');
  expandedAuditId = signal<string | null>(null);

  // {label, value} pairs for dropdowns — value is the numeric enum the backend wants.
  readonly complianceTypes = this.buildOptions(ComplianceType);
  readonly complianceResults = this.buildOptions(ComplianceResult);
  readonly auditStatuses = this.buildOptions(AuditStatus);

  recordForm = this.fb.group({
    patientID: ['', Validators.required],
    type: [ComplianceType.Policy, Validators.required],
    notes: ['']
  });

  auditForm = this.fb.group({
    scope: ['', [Validators.required, Validators.maxLength(300)]]
  });

  auditEditForm = this.fb.group({
    status: [AuditStatus.Scheduled, Validators.required],
    findings: ['']
  });

  ngOnInit(): void {
    this.loadRecords();
    this.loadAudits();
  }

  private buildOptions<T extends Record<string, string | number>>(e: T): { label: string; value: number }[] {
    return Object.keys(e)
      .filter(k => isNaN(Number(k)))
      .map(k => ({ label: k, value: e[k] as number }));
  }

  loadRecords(): void {
    this.loading.set(true);
    const filter = this.patientFilter().trim();
    const obs = filter
      ? this.complianceService.getRecordsByPatient(filter)
      : this.complianceService.getRecords();
    obs.subscribe({
      next: (r) => { this.records.set(r); this.loading.set(false); },
      error: (err) => { this.error.set(err?.response?.data?.message || err?.message || 'Failed to load records.'); this.loading.set(false); }
    });
  }

  loadAudits(): void {
    this.auditsLoading.set(true);
    this.complianceService.getAudits().subscribe({
      next: (a) => { this.audits.set(a); this.auditsLoading.set(false); },
      error: () => { this.audits.set([]); this.auditsLoading.set(false); }
    });
  }

  applyPatientFilter(value: string): void {
    this.patientFilter.set(value);
    this.loadRecords();
  }

  clearPatientFilter(): void {
    this.patientFilter.set('');
    this.loadRecords();
  }

  createRecord(): void {
    if (this.recordForm.invalid) return;
    this.formLoading.set(true);
    const v = this.recordForm.value;
    const req: CreateComplianceRecordRequest = {
      patientID: v.patientID!,
      type: Number(v.type) as ComplianceType,
      notes: v.notes || undefined
    };
    this.complianceService.createRecord(req).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.success.set('Compliance record created.');
        this.showRecordForm.set(false);
        this.recordForm.reset({ type: ComplianceType.Policy, notes: '' });
        this.loadRecords();
      },
      error: (err) => { this.formLoading.set(false); this.error.set(err?.response?.data?.message || 'Failed to create record.'); }
    });
  }

  updateResult(rec: ComplianceRecord, result: number | string): void {
    const numericResult = Number(result) as ComplianceResult;
    this.complianceService.updateRecordResult(rec.complianceID, { result: numericResult, notes: rec.notes }).subscribe({
      next: () => { this.success.set('Result updated.'); this.loadRecords(); },
      error: (err) => this.error.set(err?.response?.data?.message || 'Failed to update result.')
    });
  }

  createAudit(): void {
    if (this.auditForm.invalid) return;
    this.formLoading.set(true);
    const req: CreateAuditRequest = { scope: this.auditForm.value.scope! };
    this.complianceService.createAudit(req).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.success.set('Audit scheduled.');
        this.showAuditForm.set(false);
        this.auditForm.reset({ scope: '' });
        this.loadAudits();
      },
      error: (err) => { this.formLoading.set(false); this.error.set(err?.response?.data?.message || 'Failed to schedule audit.'); }
    });
  }

  toggleAuditEdit(audit: Audit): void {
    if (this.expandedAuditId() === audit.auditID) {
      this.expandedAuditId.set(null);
      return;
    }
    const statusValue = (AuditStatus as any)[audit.status] as AuditStatus | undefined;
    this.auditEditForm.reset({
      status: statusValue ?? AuditStatus.Scheduled,
      findings: audit.findings ?? ''
    });
    this.expandedAuditId.set(audit.auditID);
  }

  saveAuditEdit(audit: Audit): void {
    if (this.auditEditForm.invalid) return;
    const v = this.auditEditForm.value;
    this.formLoading.set(true);
    this.complianceService.updateAudit(audit.auditID, {
      status: Number(v.status) as AuditStatus,
      findings: v.findings || undefined
    }).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.success.set('Audit updated.');
        this.expandedAuditId.set(null);
        this.loadAudits();
      },
      error: (err) => { this.formLoading.set(false); this.error.set(err?.response?.data?.message || 'Failed to update audit.'); }
    });
  }

  getResultClass(result: string): string {
    const map: Record<string, string> = {
      Compliant:    'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
      NonCompliant: 'bg-red-500/15 text-red-400 ring-red-500/30',
      Pending:      'bg-yellow-500/15 text-yellow-400 ring-yellow-500/30'
    };
    return map[result] || 'bg-slate-700/50 text-slate-400 ring-slate-600/40';
  }

  getAuditStatusClass(status: string): string {
    const map: Record<string, string> = {
      Scheduled:  'bg-cyan-500/15 text-cyan-400 ring-cyan-500/30',
      InProgress: 'bg-yellow-500/15 text-yellow-400 ring-yellow-500/30',
      Completed:  'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
      Cancelled:  'bg-red-500/15 text-red-400 ring-red-500/30'
    };
    return map[status] || 'bg-slate-700/50 text-slate-400 ring-slate-600/40';
  }

  dismissToast(): void {
    this.success.set('');
    this.error.set('');
  }
}
