import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface DispenseRequest { prescriptionID: number; }

@Injectable({ providedIn: 'root' })
export class DispenseService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/Dispense`;

  dispense(payload: DispenseRequest): Observable<unknown> {
    return this.http.post(this.base, payload);
  }
}
