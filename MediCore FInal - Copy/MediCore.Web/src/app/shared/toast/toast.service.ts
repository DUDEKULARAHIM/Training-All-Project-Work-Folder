import { Injectable, signal } from '@angular/core';

export type ToastVariant = 'success' | 'danger' | 'warning' | 'info';

export interface Toast {
  id: number;
  text: string;
  variant: ToastVariant;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private next = 1;
  readonly toasts = signal<Toast[]>([]);

  success(text: string) { this.show(text, 'success'); }
  error(text: string)   { this.show(text, 'danger');  }
  warn(text: string)    { this.show(text, 'warning'); }
  info(text: string)    { this.show(text, 'info');    }

  show(text: string, variant: ToastVariant = 'info', timeoutMs = 4000): void {
    const id = this.next++;
    this.toasts.update(list => [...list, { id, text, variant }]);
    setTimeout(() => this.dismiss(id), timeoutMs);
  }

  dismiss(id: number): void {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }
}
