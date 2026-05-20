import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PrescriptionItemRequest {
  medicine: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface PrescriptionRequest {
  emrID: number;
  doctorID: number;
  prescriptionItems: PrescriptionItemRequest[];
}

export interface QueuedPrescriptionDto {
  prescriptionID?: number;
  doctorID?: number;
  patientID?: number;
  status?: string;
  date?: string;
  [key: string]: unknown;
}

export interface PaginatedQueue<T> {
  items?: T[];
  data?: T[];
  totalCount?: number;
  pageNumber?: number;
  pageSize?: number;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class PrescriptionService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  create(payload: PrescriptionRequest): Observable<unknown> {
    return this.http.post(`${this.base}/Prescription`, payload);
  }

  getQueue(pageNumber: number, pageSize: number, doctorId?: number): Observable<PaginatedQueue<QueuedPrescriptionDto>> {
    let params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);
    if (doctorId != null) params = params.set('doctorId', doctorId);
    return this.http.get<PaginatedQueue<QueuedPrescriptionDto>>(`${this.base}/Pharmacy/queue`, { params });
  }
}
