import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ComplianceRequest {
  patientID: number;
  type: string;
  result: string;
  note: string;
}

export interface ComplianceResponse {
  complianceId?: number;
  message?: string;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class ComplianceService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/Compliance`;

  create(payload: ComplianceRequest): Observable<ComplianceResponse> {
    return this.http.post<ComplianceResponse>(this.base, payload);
  }
}
