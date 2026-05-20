export enum Gender {
  Male = 'Male',
  Female = 'Female',
  Other = 'Other'
}

export enum DocType {
  ID = 'ID',
  Insurance = 'Insurance',
  MedicalHistory = 'MedicalHistory',
  Other = 'Other'
}

export interface Patient {
  patientID: string;
  name:string;
  email:string;
  dob: string;
  gender: Gender;
  address: string;
  phone: string;
  insuranceID?: string;
  status: boolean;
}

export interface PatientDocument {
  documentId: string;
  patientId: string;
  fileUri: string;
  fileName: string;
  docType: DocType;
  uploadedAt: string;
}

export interface CreatePatientRequest {
  patientID: string;
  dob: string;
  gender: Gender;
  address: string;
  phone: string;
  insuranceID?: string;
}

export interface UpdatePatientRequest {
  dob?: string;
  gender?: Gender;
  address?: string;
  phone?: string;
  insuranceID?: string;
}
