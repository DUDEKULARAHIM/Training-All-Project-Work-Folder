export type DocType = 'Passport' | 'IDCard' | 'InsuranceCard' | 'MedicalReport' | 'Other';

export const DOC_TYPES: DocType[] = ['Passport', 'IDCard', 'InsuranceCard', 'MedicalReport', 'Other'];

export interface DocumentDetails {
  patientDocumentID: number;
  patientID: number;
  docType: string;
  fileUri: string;
  uploadedDate: string;
  verificationStatus: boolean;
}

export interface DocumentUploadResponse {
  documentId: number;
  fileUri: string;
  message: string;
}
