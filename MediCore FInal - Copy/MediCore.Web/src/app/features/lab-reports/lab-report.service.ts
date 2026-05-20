import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LabReportRequest {
  labTestID: number;
  fileURI: string;
  notes: string;
}

export interface LabReportSummary {
  labReportID?: number;
  labTestID?: number;
  fileURI?: string;
  notes?: string;
  date?: string;
  [key: string]: unknown;
}

export interface PagedResponse<T> {
  items?: T[];
  data?: T[];
  totalCount?: number;
  pageNumber?: number;
  pageSize?: number;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class LabReportService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/LabReport`;

  attach(payload: LabReportRequest): Observable<unknown> {
    return this.http.post(`${this.base}/attach`, payload);
  }

  queued(pageNumber: number, pageSize: number, labTestId?: number): Observable<PagedResponse<LabReportSummary>> {
    let params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);
    if (labTestId != null) params = params.set('labTestId', labTestId);
    return this.http.get<PagedResponse<LabReportSummary>>(`${this.base}/queued`, { params });
  }
}
