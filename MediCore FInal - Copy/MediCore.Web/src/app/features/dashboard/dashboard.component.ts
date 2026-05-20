import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/auth/auth.models';

interface Tile {
  title: string;
  description: string;
  link: string;
  icon: string;
  color: string;
  roles: Role[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <h2 class="page-title">Welcome, {{ user()?.name || 'User' }}</h2>
    <p class="text-muted mb-4">Quick access to MediCore modules available to your role.</p>

    <div class="row g-3">
      @for (tile of tiles; track tile.link) {
        @if (auth.hasRole(tile.roles)) {
          <div class="col-md-4 col-lg-3">
            <a [routerLink]="tile.link" class="text-decoration-none">
              <div class="card shadow-sm h-100 border-0">
                <div class="card-body">
                  <div class="d-flex align-items-center mb-2">
                    <div class="rounded p-2 me-3" [style.background]="tile.color + '20'" [style.color]="tile.color">
                      <i class="bi {{ tile.icon }}" style="font-size: 1.4rem;"></i>
                    </div>
                    <h6 class="mb-0 text-dark">{{ tile.title }}</h6>
                  </div>
                  <small class="text-muted">{{ tile.description }}</small>
                </div>
              </div>
            </a>
          </div>
        }
      }
    </div>
  `
})
export class DashboardComponent {
  auth = inject(AuthService);
  user = this.auth.user;

  tiles: Tile[] = [
    { title: 'Patients',      description: 'Register and view patient records',   link: '/patients',      icon: 'bi-people',          color: '#0d6efd', roles: [Role.Admin, Role.Patient] },
    { title: 'Appointments',  description: 'Book and manage appointments',         link: '/appointments',  icon: 'bi-calendar2-event', color: '#198754', roles: [Role.Admin, Role.Patient, Role.Doctor] },
    { title: 'Documents',     description: 'Upload, verify and download patient documents', link: '/documents', icon: 'bi-folder2-open', color: '#0aa2c0', roles: [Role.Admin, Role.Patient, Role.Doctor] },
    { title: 'EMR',           description: 'Electronic medical records',           link: '/emr',           icon: 'bi-file-medical',    color: '#6f42c1', roles: [Role.Admin, Role.Doctor] },
    { title: 'Prescriptions', description: 'Issue prescriptions',                  link: '/prescriptions', icon: 'bi-prescription2',   color: '#fd7e14', roles: [Role.Admin, Role.Doctor] },
    { title: 'Pharmacy',      description: 'Prescription queue',                   link: '/pharmacy',      icon: 'bi-capsule',         color: '#20c997', roles: [Role.Admin, Role.Pharmacist] },
    { title: 'Dispense',      description: 'Dispense medicines',                   link: '/dispense',      icon: 'bi-bag-check',       color: '#0dcaf0', roles: [Role.Admin, Role.Pharmacist] },
    { title: 'Medicines',     description: 'Add/manage medicine inventory & stock', link: '/medicines',    icon: 'bi-box-seam',        color: '#198754', roles: [Role.Admin, Role.Pharmacist] },
    { title: 'Lab Tests',     description: 'Order and track lab tests',            link: '/lab-tests',     icon: 'bi-clipboard-pulse', color: '#dc3545', roles: [Role.Admin, Role.Doctor, Role.Lab_Technician] },
    { title: 'Lab Reports',   description: 'Attach and review reports',            link: '/lab-reports',   icon: 'bi-file-earmark-medical', color: '#d63384', roles: [Role.Admin, Role.Doctor, Role.Lab_Technician] },
    { title: 'Bills',         description: 'Create and view patient bills',        link: '/bills',         icon: 'bi-receipt',         color: '#ffc107', roles: [Role.Admin, Role.Finance_Officer, Role.Doctor] },
    { title: 'Compliance',    description: 'Compliance records',                   link: '/compliance',    icon: 'bi-shield-check',    color: '#6610f2', roles: [Role.Admin, Role.Finance_Officer] },
    { title: 'Users',         description: 'Manage system users',                  link: '/users',         icon: 'bi-person-gear',     color: '#495057', roles: [Role.Admin] }
  ];
}
