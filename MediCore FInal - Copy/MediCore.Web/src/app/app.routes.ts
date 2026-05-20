import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { roleGuard } from './core/auth/role.guard';
import { Role } from './core/auth/auth.models';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },

  {
    path: 'login',
    loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./features/auth/forgot-password.component').then(m => m.ForgotPasswordComponent)
  },

  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./shared/layout/shell.component').then(m => m.ShellComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'patients',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Patient, Role.Doctor] },
        loadComponent: () => import('./features/patients/patient-list.component').then(m => m.PatientListComponent)
      },
      {
        path: 'patients/register',
        loadComponent: () => import('./features/patients/patient-register.component').then(m => m.PatientRegisterComponent)
      },
      {
        path: 'documents',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Patient, Role.Doctor] },
        loadComponent: () => import('./features/documents/documents.component').then(m => m.DocumentsComponent)
      },
      {
        path: 'patients/:patientId/documents',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Patient, Role.Doctor] },
        loadComponent: () => import('./features/documents/documents.component').then(m => m.DocumentsComponent)
      },
      {
        path: 'appointments',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Patient, Role.Doctor] },
        loadComponent: () => import('./features/appointments/appointments.component').then(m => m.AppointmentsComponent)
      },
      {
        path: 'emr',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Doctor] },
        loadComponent: () => import('./features/emr/emr.component').then(m => m.EmrComponent)
      },
      {
        path: 'prescriptions',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Doctor] },
        loadComponent: () => import('./features/prescriptions/prescriptions.component').then(m => m.PrescriptionsComponent)
      },
      {
        path: 'pharmacy',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Pharmacist] },
        loadComponent: () => import('./features/pharmacy/pharmacy.component').then(m => m.PharmacyComponent)
      },
      {
        path: 'dispense',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Pharmacist] },
        loadComponent: () => import('./features/dispense/dispense.component').then(m => m.DispenseComponent)
      },
      {
        path: 'medicines',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Pharmacist] },
        loadComponent: () => import('./features/medicines/medicines.component').then(m => m.MedicinesComponent)
      },
      {
        path: 'lab-tests',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Doctor, Role.Lab_Technician] },
        loadComponent: () => import('./features/lab-tests/lab-tests.component').then(m => m.LabTestsComponent)
      },
      {
        path: 'lab-reports',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Doctor, Role.Lab_Technician] },
        loadComponent: () => import('./features/lab-reports/lab-reports.component').then(m => m.LabReportsComponent)
      },
      {
        path: 'bills',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Finance_Officer, Role.Doctor] },
        loadComponent: () => import('./features/bills/bills.component').then(m => m.BillsComponent)
      },
      {
        path: 'compliance',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin, Role.Finance_Officer] },
        loadComponent: () => import('./features/compliance/compliance.component').then(m => m.ComplianceComponent)
      },
      {
        path: 'users',
        canActivate: [roleGuard],
        data: { roles: [Role.Admin] },
        loadComponent: () => import('./features/users/users.component').then(m => m.UsersComponent)
      },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' }
    ]
  },

  { path: '**', redirectTo: 'login' }
];
