import { Injectable, signal, effect, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'medicore-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);

  readonly mode = signal<ThemeMode>(this.readInitial());

  constructor() {
    effect(() => {
      const m = this.mode();
      if (!this.isBrowser) return;
      const root = document.documentElement;
      if (m === 'dark') root.classList.add('dark');
      else root.classList.remove('dark');
      try { localStorage.setItem(STORAGE_KEY, m); } catch {}
    });
  }

  toggle(): void {
    this.mode.update(m => (m === 'dark' ? 'light' : 'dark'));
  }

  set(m: ThemeMode): void {
    this.mode.set(m);
  }

  private readInitial(): ThemeMode {
    if (!this.isBrowser) return 'light';
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
