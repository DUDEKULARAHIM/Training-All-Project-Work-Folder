import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  PagedResult,
  PatientDeleteResponse,
  PatientDetails,
  PatientRequest,
  PatientResponse,
  PatientSearchQuery
} from './patient.models';

@Injectable({ providedIn: 'root' })
export class PatientService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/Patient`;

  register(payload: PatientRequest): Observable<{ message: string; patientId: number }> {
    return this.http.post<{ message: string; patientId: number }>(`${this.base}/register`, payload);
  }

  getAll(): Observable<PatientDetails[]> {
    return this.http.get<PatientDetails[]>(`${this.base}/GetAll`);
  }

  search(query: PatientSearchQuery): Observable<PagedResult<PatientResponse>> {
    let params = new HttpParams();
    if (query.search) params = params.set('Search', query.search);
    if (query.page != null) params = params.set('Page', query.page);
    if (query.pageSize != null) params = params.set('PageSize', query.pageSize);
    return this.http.get<PagedResult<PatientResponse>>(`${this.base}/search`, { params });
  }

  delete(patientId: number): Observable<PatientDeleteResponse> {
    return this.http.delete<PatientDeleteResponse>(`${this.base}/${patientId}`);
  }
}
