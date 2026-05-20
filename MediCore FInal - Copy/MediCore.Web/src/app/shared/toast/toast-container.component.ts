import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="true">
      @for (t of toast.toasts(); track t.id) {
        <div class="alert alert-{{ t.variant }} alert-floating shadow-sm d-flex align-items-center"
             role="alert" style="position: relative; margin-bottom: 0.5rem;">
          <span class="me-auto">{{ t.text }}</span>
          <button type="button" class="btn-close ms-3" aria-label="Close"
                  (click)="toast.dismiss(t.id)"></button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack { position: fixed; top: 75px; right: 20px; z-index: 1080; min-width: 320px; }
  `]
})
export class ToastContainerComponent {
  toast = inject(ToastService);
}
