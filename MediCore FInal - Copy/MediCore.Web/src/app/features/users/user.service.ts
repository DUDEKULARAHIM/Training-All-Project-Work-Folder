import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Role } from '../../core/auth/auth.models';

export interface UserResponse {
  userID: number;
  userName: string;
  email: string;
  roleName: string;
  phone: string;
  status: boolean;
}

export interface UpdateUserRequest {
  userName: string;
  roleName: Role;
  email: string;
  phone?: string;
  status?: boolean;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/User`;

  getAll(): Observable<UserResponse[]> {
    return this.http.get<UserResponse[]>(`${this.base}/GetAll`);
  }

  update(id: number, payload: UpdateUserRequest): Observable<{ Message: string }> {
    return this.http.put<{ Message: string }>(`${this.base}/update/${id}`, payload);
  }

  delete(id: number): Observable<{ Message: string }> {
    return this.http.delete<{ Message: string }>(`${this.base}/delete/${id}`);
  }
}
