import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ToastService } from '../../shared/toast/toast.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !req.url.includes('/Auth/')) {
        const refreshToken = auth.getRefreshToken();
        if (refreshToken) {
          return auth.refresh(refreshToken).pipe(
            switchMap(res => {
              const retried = req.clone({
                setHeaders: { Authorization: `Bearer ${res.accessToken}` }
              });
              return next(retried);
            }),
            catchError(refreshErr => {
              auth.logout();
              router.navigate(['/login']);
              toast.error('Session expired. Please log in again.');
              return throwError(() => refreshErr);
            })
          );
        }
        auth.logout();
        router.navigate(['/login']);
      }

      if (err.status === 403) {
        toast.error('You are not authorized to perform this action.');
      } else if (err.status >= 500) {
        toast.error(extractMessage(err) || 'Server error. Please try again.');
      } else if (err.status === 0) {
        toast.error('Cannot reach the API. Is the .NET server running?');
      }

      return throwError(() => err);
    })
  );
};

function extractMessage(err: HttpErrorResponse): string {
  const body = err.error;
  if (typeof body === 'string') return body;
  if (body && typeof body === 'object') {
    return (body.error as string) || (body.message as string) || (body.Message as string) || '';
  }
  return '';
}
