import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserResponse, UserService } from './user.service';
import { Role } from '../../core/auth/auth.models';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="d-flex align-items-center mb-3">
      <h2 class="page-title mb-0">Users</h2>
      <button class="btn btn-outline-secondary ms-auto" (click)="load()">
        <i class="bi bi-arrow-clockwise me-1"></i>Refresh
      </button>
    </div>

    @if (loading()) {
      <div class="text-center py-5"><span class="spinner-border"></span></div>
    } @else {
      <div class="card shadow-sm">
        <div class="table-responsive">
          <table class="table mb-0">
            <thead class="table-light">
              <tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Active</th><th>Actions</th></tr>
            </thead>
            <tbody>
              @for (u of users(); track u.userID) {
                <tr>
                  <td>{{ u.userID }}</td>
                  <td>{{ u.userName }}</td>
                  <td>{{ u.email }}</td>
                  <td>{{ u.phone }}</td>
                  <td><span class="badge bg-secondary">{{ u.roleName }}</span></td>
                  <td>
                    @if (u.status) { <span class="badge bg-success">Yes</span> } @else { <span class="badge bg-secondary">No</span> }
                  </td>
                  <td class="text-nowrap">
                    <button class="btn btn-sm btn-outline-primary me-2" (click)="startEdit(u)">
                      <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" (click)="remove(u)">
                      <i class="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="text-center py-4 text-muted">No users found.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }

    @if (editing()) {
      <div class="modal d-block" tabindex="-1" style="background: rgba(0,0,0,0.4);">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">Edit user #{{ editing()!.userID }}</h5>
              <button type="button" class="btn-close" (click)="cancelEdit()"></button>
            </div>
            <div class="modal-body">
              <form [formGroup]="editForm">
                <div class="mb-3">
                  <label class="form-label">User name</label>
                  <input type="text" class="form-control" formControlName="userName">
                </div>
                <div class="mb-3">
                  <label class="form-label">Email</label>
                  <input type="email" class="form-control" formControlName="email">
                </div>
                <div class="mb-3">
                  <label class="form-label">Phone</label>
                  <input type="tel" class="form-control" formControlName="phone">
                </div>
                <div class="mb-3">
                  <label class="form-label">Role</label>
                  <select class="form-select" formControlName="roleName">
                    @for (r of roles; track r) {
                      <option [value]="r">{{ r }}</option>
                    }
                  </select>
                </div>
                <div class="form-check">
                  <input class="form-check-input" type="checkbox" formControlName="status" id="uStatus">
                  <label class="form-check-label" for="uStatus">Active</label>
                </div>
              </form>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="cancelEdit()">Cancel</button>
              <button class="btn btn-primary" [disabled]="editForm.invalid || saving()" (click)="saveEdit()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-2"></span> }
                Save changes
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class UsersComponent {
  private fb = inject(FormBuilder);
  private svc = inject(UserService);
  private toast = inject(ToastService);

  loading = signal(false);
  saving = signal(false);
  users = signal<UserResponse[]>([]);
  editing = signal<UserResponse | null>(null);

  roles = Object.values(Role);

  editForm = this.fb.nonNullable.group({
    userName: ['', Validators.required],
    roleName: [Role.Patient, Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    status: [true]
  });

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.svc.getAll().subscribe({
      next: list => { this.users.set(list); this.loading.set(false); },
      error: err => { this.loading.set(false); this.toast.error(typeof err?.error === 'string' ? err.error : 'Failed to load users.'); }
    });
  }

  startEdit(u: UserResponse): void {
    this.editing.set(u);
    this.editForm.setValue({
      userName: u.userName,
      roleName: (u.roleName as Role) ?? Role.Patient,
      email: u.email,
      phone: u.phone ?? '',
      status: !!u.status
    });
  }

  cancelEdit(): void { this.editing.set(null); }

  saveEdit(): void {
    const u = this.editing();
    if (!u || this.editForm.invalid) return;
    this.saving.set(true);
    this.svc.update(u.userID, this.editForm.getRawValue()).subscribe({
      next: r => { this.saving.set(false); this.toast.success(r.Message || 'User updated.'); this.cancelEdit(); this.load(); },
      error: err => { this.saving.set(false); this.toast.error(err?.error?.Message || 'Update failed.'); }
    });
  }

  remove(u: UserResponse): void {
    if (!confirm(`Delete user "${u.userName}"?`)) return;
    this.svc.delete(u.userID).subscribe({
      next: r => { this.toast.success(r.Message || 'User deleted.'); this.load(); },
      error: err => this.toast.error(err?.error?.Message || 'Delete failed.')
    });
  }
}
