import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Medicine, MedicineRequest } from './medicine.models';

@Injectable({ providedIn: 'root' })
export class MedicineService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/Medicine`;

  list(search?: string, activeOnly = false): Observable<Medicine[]> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    if (activeOnly) params = params.set('activeOnly', true);
    return this.http.get<Medicine[]>(this.base, { params });
  }

  lowStock(threshold = 5): Observable<Medicine[]> {
    const params = new HttpParams().set('threshold', threshold);
    return this.http.get<Medicine[]>(`${this.base}/low-stock`, { params });
  }

  getById(id: number): Observable<Medicine> {
    return this.http.get<Medicine>(`${this.base}/${id}`);
  }

  create(payload: MedicineRequest): Observable<Medicine> {
    return this.http.post<Medicine>(this.base, payload);
  }

  update(id: number, payload: MedicineRequest): Observable<Medicine> {
    return this.http.put<Medicine>(`${this.base}/${id}`, payload);
  }

  adjustStock(id: number, delta: number): Observable<Medicine> {
    const params = new HttpParams().set('delta', delta);
    return this.http.post<Medicine>(`${this.base}/${id}/adjust-stock`, null, { params });
  }

  deactivate(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
