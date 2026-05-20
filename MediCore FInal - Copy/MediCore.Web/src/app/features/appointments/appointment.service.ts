import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ScheduleSlot {
  scheduleID: number;
  doctorId: number;
  doctorName: string;
  date: string;
  timeSlot: string;
  availability: boolean;
}

export interface AppointmentRequest {
  patientID: number;
  doctorID: number;
  date: string;
  time: string;
  idempotencyKey: string;
}

export interface AppointmentResponse {
  appointmentID: number;
  patientID: number;
  doctorID: number;
  date: string;
  time: string;
  idempotencyKey: string;
  status: string;
}

export interface RescheduleRequest {
  newDate: string;
  newTime: string;
}

export interface DoctorAppointment {
  appointmentID: number;
  patientID: number;
  patientName: string | null;
  doctorID: number;
  date: string;
  time: string;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class AppointmentService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/Appointment`;

  getFreeSlots(doctorId: number, date: string): Observable<ScheduleSlot[]> {
    const params = new HttpParams().set('doctorId', doctorId).set('date', date);
    return this.http.get<ScheduleSlot[]>(`${this.base}/Schedules`, { params });
  }

  book(payload: AppointmentRequest): Observable<AppointmentResponse> {
    return this.http.post<AppointmentResponse>(`${this.base}/Create`, payload);
  }

  cancel(id: number): Observable<{ appointmentId: number; message: string }> {
    return this.http.put<{ appointmentId: number; message: string }>(`${this.base}/cancel/${id}`, {});
  }

  reschedule(id: number, payload: RescheduleRequest): Observable<{ status: boolean; message: string }> {
    return this.http.put<{ status: boolean; message: string }>(`${this.base}/${id}/reschedule`, payload);
  }

  getByDoctor(doctorId: number): Observable<DoctorAppointment[]> {
    return this.http.get<DoctorAppointment[]>(`${this.base}/doctor/${doctorId}`);
  }
}
