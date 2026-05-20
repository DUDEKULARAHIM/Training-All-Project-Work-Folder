import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { Role } from './auth.models';
import { ToastService } from '../../shared/toast/toast.service';

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const allowed = (route.data['roles'] as Role[] | undefined) ?? [];
  if (allowed.length === 0 || auth.hasRole(allowed)) return true;

  toast.error('You do not have permission to view that page.');
  router.navigate(['/dashboard']);
  return false;
};
