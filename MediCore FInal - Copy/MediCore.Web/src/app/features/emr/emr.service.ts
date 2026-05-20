import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface EmrRequest {
  patientID: number;
  doctorID: number;
  diagnosis: string;
  treatmentPlan: string;
}

export interface EmrResponse {
  emrId: number;
  date: string;
  diagnosis: string;
  treatmentPlan: string;
  prescriptions?: unknown[];
}

@Injectable({ providedIn: 'root' })
export class EmrService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/Emr`;

  create(payload: EmrRequest): Observable<{ emrId: number }> {
    return this.http.post<{ emrId: number }>(this.base, payload);
  }

  getByPatient(patientId: number): Observable<EmrResponse[]> {
    const params = new HttpParams().set('patientId', patientId);
    return this.http.get<EmrResponse[]>(this.base, { params });
  }
}
