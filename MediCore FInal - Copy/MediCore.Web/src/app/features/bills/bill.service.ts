import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface BillItem {
  itemName: string;
  rate: number;
}

export interface CreateBillRequest {
  patientID: number;
  date: string;
  status: boolean;
  billItems: BillItem[];
}

export interface BillResponse {
  billID: number;
  message: string;
}

export interface BillItemSummary {
  billItemID: number;
  itemName: string;
  rate: number;
}

export interface BillSummary {
  billID: number;
  patientID: number;
  date: string;
  status: boolean;
  amount: number;
  billItems: BillItemSummary[];
}

@Injectable({ providedIn: 'root' })
export class BillService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/Bill`;

  create(payload: CreateBillRequest): Observable<BillResponse> {
    return this.http.post<BillResponse>(this.base, payload);
  }

  getByPatient(patientId: number): Observable<BillSummary[]> {
    return this.http.get<BillSummary[]>(`${this.base}/by-patient/${patientId}`);
  }
}
