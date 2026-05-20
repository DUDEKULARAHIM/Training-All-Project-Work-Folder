// Numeric enums mirror the backend exactly.
// Backend: ComplianceLibrary.Enums.ComplianceType, ComplianceResult, AuditStatus
export enum ComplianceType {
  Policy = 1,
  Document = 2
}

export enum ComplianceResult {
  Compliant = 1,
  NonCompliant = 2,
  Pending = 3
}

export enum AuditStatus {
  Scheduled = 1,
  InProgress = 2,
  Completed = 3,
  Cancelled = 4
}

// Response DTOs — backend serializes enums via .ToString(), so these are strings on the wire.
export interface ComplianceRecord {
  complianceID: string;
  patientID: string;
  type: string;          // "Policy" | "Document"
  result: string;        // "Compliant" | "NonCompliant" | "Pending"
  notes?: string;
  date: string;
  updatedAt?: string;
}

export interface Audit {
  auditID: string;
  adminID: string;
  scope: string;
  findings?: string;
  status: string;        // "Scheduled" | "InProgress" | "Completed" | "Cancelled"
  date: string;
  updatedAt?: string;
}

// Request DTOs — enum values go as integers (no JsonStringEnumConverter is registered server-side).
export interface CreateComplianceRecordRequest {
  patientID: string;
  type: ComplianceType;
  notes?: string;
}

export interface UpdateComplianceResultRequest {
  result: ComplianceResult;
  notes?: string;
}

export interface CreateAuditRequest {
  scope: string;
}

export interface UpdateAuditRequest {
  status: AuditStatus;
  findings?: string;
}
