import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DocumentDetails, DocumentUploadResponse } from './document.models';

@Injectable({ providedIn: 'root' })
export class PatientDocumentService {
  private http = inject(HttpClient);
  // PatientDocumentController is mounted at /api/patients (no /v1 prefix)
  private base = '/api/patients';

  upload(patientId: number, file: File, docType: string): Observable<DocumentUploadResponse> {
    const form = new FormData();
    form.append('File', file);
    form.append('DocType', docType);
    return this.http.post<DocumentUploadResponse>(`${this.base}/${patientId}/documents`, form);
  }

  list(patientId: number): Observable<DocumentDetails[]> {
    return this.http.get<DocumentDetails[]>(`${this.base}/${patientId}/documents`);
  }

  download(patientId: number): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.base}/${patientId}/documents/download`, {
      observe: 'response',
      responseType: 'blob'
    });
  }

  verify(patientId: number, documentId: number): Observable<DocumentDetails> {
    return this.http.put<DocumentDetails>(
      `${this.base}/${patientId}/documents/${documentId}/verify`,
      {}
    );
  }
}
