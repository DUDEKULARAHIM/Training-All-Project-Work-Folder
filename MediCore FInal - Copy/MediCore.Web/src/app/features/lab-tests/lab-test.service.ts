import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LabTestRequest {
  patientID: number;
  technicianID: number;
  type: string;
  date: string;
  status: boolean;
  // Required when an Admin orders. Doctors leave this null — backend uses JWT.
  doctorID?: number | null;
}

export interface LabTestSummary {
  labTestID?: number;
  patientID?: number;
  technicianID?: number;
  type?: string;
  date?: string;
  status?: boolean | string;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class LabTestService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/LabTest`;

  create(payload: LabTestRequest): Observable<{ labTestID: number; message: string }> {
    return this.http.post<{ labTestID: number; message: string }>(`${this.base}/lab/tests/`, payload);
  }

  pending(): Observable<LabTestSummary[]> {
    return this.http.get<LabTestSummary[]>(`${this.base}/lab/testStatus`);
  }

  all(): Observable<LabTestSummary[]> {
    return this.http.get<LabTestSummary[]>(`${this.base}/lab/allTests`);
  }
}
