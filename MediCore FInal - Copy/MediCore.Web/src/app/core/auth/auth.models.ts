export enum Role {
  Admin = 'Admin',
  Patient = 'Patient',
  Doctor = 'Doctor',
  Nurse = 'Nurse',
  Pharmacist = 'Pharmacist',
  Lab_Technician = 'Lab_Technician',
  Finance_Officer = 'Finance_Officer'
}

export enum Gender {
  Male = 'Male',
  Female = 'Female',
  Other = 'Other'
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  roleName: Role;
  phone?: string;
}

export interface ForgotPasswordRequest {
  email: string;
  newPassword: string;
  confirmPassword: string;
}

export interface JwtPayload {
  nameid?: string;
  unique_name?: string;
  email?: string;
  role?: string | string[];
  exp?: number;
  [key: string]: unknown;
}

export interface CurrentUser {
  userId: number;
  name: string;
  email: string;
  role: Role;
}
