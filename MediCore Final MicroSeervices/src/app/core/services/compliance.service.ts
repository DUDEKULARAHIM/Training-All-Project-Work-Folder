import { Injectable } from '@angular/core';
import { from, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import axios from 'axios';

import {
  ComplianceRecord, Audit,
  CreateComplianceRecordRequest, UpdateComplianceResultRequest,
  CreateAuditRequest, UpdateAuditRequest
} from '../models/compliance.model';
import { environment } from '../../../environments/environment';

// JWT is attached globally by registerAxiosAuthInterceptor (see app.config.ts).
@Injectable({ providedIn: 'root' })
export class ComplianceService {
  private readonly apiUrl = `${environment.apiGatewayUrl}/api/compliance`;

  createRecord(request: CreateComplianceRecordRequest): Observable<ComplianceRecord> {
    return from(axios.post<ComplianceRecord>(`${this.apiUrl}/records`, request))
      .pipe(map(r => r.data));
  }

  getRecords(): Observable<ComplianceRecord[]> {
    return from(axios.get<ComplianceRecord[]>(`${this.apiUrl}/records`))
      .pipe(map(r => r.data));
  }

  getRecordById(id: string): Observable<ComplianceRecord> {
    return from(axios.get<ComplianceRecord>(`${this.apiUrl}/records/${id}`))
      .pipe(map(r => r.data));
  }

  getRecordsByPatient(patientId: string): Observable<ComplianceRecord[]> {
    return from(axios.get<ComplianceRecord[]>(`${this.apiUrl}/records/patient/${patientId}`))
      .pipe(map(r => r.data));
  }

  updateRecordResult(id: string, request: UpdateComplianceResultRequest): Observable<ComplianceRecord> {
    return from(axios.put<ComplianceRecord>(`${this.apiUrl}/records/${id}/result`, request))
      .pipe(map(r => r.data));
  }

  createAudit(request: CreateAuditRequest): Observable<Audit> {
    return from(axios.post<Audit>(`${this.apiUrl}/audits`, request))
      .pipe(map(r => r.data));
  }

  getAudits(): Observable<Audit[]> {
    return from(axios.get<Audit[]>(`${this.apiUrl}/audits`))
      .pipe(map(r => r.data));
  }

  getAuditById(id: string): Observable<Audit> {
    return from(axios.get<Audit>(`${this.apiUrl}/audits/${id}`))
      .pipe(map(r => r.data));
  }

  updateAudit(id: string, request: UpdateAuditRequest): Observable<Audit> {
    return from(axios.put<Audit>(`${this.apiUrl}/audits/${id}`, request))
      .pipe(map(r => r.data));
  }
}
