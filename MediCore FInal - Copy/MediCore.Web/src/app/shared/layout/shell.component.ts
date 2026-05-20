import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/auth/auth.models';

interface NavItem {
  label: string;
  link: string;
  icon: string;
  roles: Role[];
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-shell">
      <nav class="navbar-fixed">
        <span class="brand">
          <i class="bi bi-heart-pulse-fill text-danger me-2"></i>MediCore
        </span>
        <div class="ms-auto d-flex align-items-center gap-3">
          <span class="text-muted small">{{ user()?.name }} ({{ user()?.email }})</span>
          <span class="role-badge">{{ user()?.role }}</span>
          <button class="btn btn-sm btn-outline-secondary" (click)="logout()">
            <i class="bi bi-box-arrow-right me-1"></i>Logout
          </button>
        </div>
      </nav>

      <aside class="sidebar">
        <div class="px-3 py-2 small text-uppercase text-muted">Navigation</div>
        @for (item of visibleNav(); track item.link) {
          <a [routerLink]="item.link" routerLinkActive="active">
            <i class="bi {{ item.icon }} me-2"></i>{{ item.label }}
          </a>
        }
      </aside>

      <main class="content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `
})
export class ShellComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  user = this.auth.user;

  private nav: NavItem[] = [
    { label: 'Dashboard',     link: '/dashboard',     icon: 'bi-speedometer2',    roles: [Role.Admin, Role.Patient, Role.Doctor, Role.Nurse, Role.Pharmacist, Role.Lab_Technician, Role.Finance_Officer] },
    { label: 'Patients',      link: '/patients',      icon: 'bi-people',          roles: [Role.Admin, Role.Patient, Role.Doctor] },
    { label: 'Appointments',  link: '/appointments',  icon: 'bi-calendar2-event', roles: [Role.Admin, Role.Patient, Role.Doctor] },
    { label: 'Documents',     link: '/documents',     icon: 'bi-folder2-open',    roles: [Role.Admin, Role.Patient, Role.Doctor] },
    { label: 'EMR',           link: '/emr',           icon: 'bi-file-medical',    roles: [Role.Admin, Role.Doctor] },
    { label: 'Prescriptions', link: '/prescriptions', icon: 'bi-prescription2',   roles: [Role.Admin, Role.Doctor] },
    { label: 'Pharmacy',      link: '/pharmacy',      icon: 'bi-capsule',         roles: [Role.Admin, Role.Pharmacist] },
    { label: 'Dispense',      link: '/dispense',      icon: 'bi-bag-check',       roles: [Role.Admin, Role.Pharmacist] },
    { label: 'Medicines',     link: '/medicines',     icon: 'bi-box-seam',        roles: [Role.Admin, Role.Pharmacist] },
    { label: 'Lab Tests',     link: '/lab-tests',     icon: 'bi-clipboard-pulse', roles: [Role.Admin, Role.Doctor, Role.Lab_Technician] },
    { label: 'Lab Reports',   link: '/lab-reports',   icon: 'bi-file-earmark-medical', roles: [Role.Admin, Role.Doctor, Role.Lab_Technician] },
    { label: 'Bills',         link: '/bills',         icon: 'bi-receipt',         roles: [Role.Admin, Role.Finance_Officer, Role.Doctor] },
    { label: 'Compliance',    link: '/compliance',    icon: 'bi-shield-check',    roles: [Role.Admin, Role.Finance_Officer] },
    { label: 'Users',         link: '/users',         icon: 'bi-person-gear',     roles: [Role.Admin] }
  ];

  visibleNav = computed(() => {
    const role = this.user()?.role;
    if (!role) return [];
    return this.nav.filter(n => n.roles.includes(role));
  });

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
