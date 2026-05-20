import { Gender } from '../../core/auth/auth.models';

export interface PatientRequest {
  userID: number;
  name: string;
  dob: string;
  gender: Gender;
  address: string;
  insuranceID?: number | null;
}

export interface PatientResponse {
  patientID: number;
  name: string;
  dob: string;
  gender: Gender;
  address: string;
  insuranceID?: number | null;
}

export interface PatientDetails {
  patientID: number;
  name: string;
  email: string;
  phone: string;
  dob: string;
  gender: Gender;
  address: string;
  insuranceID?: number | null;
  insuranceAmount?: number | null;
}

export interface PatientSearchQuery {
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface PagedResult<T> {
  data: T[];
  totalCount: number;
}

export interface PatientDeleteResponse {
  patientID: number;
  message: string;
}
