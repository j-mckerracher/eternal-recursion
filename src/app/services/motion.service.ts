import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'animations-paused';

@Injectable({ providedIn: 'root' })
export class MotionService {
  private readonly media =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  private readonly _paused = signal<boolean>(this.readInitial());
  readonly paused = this._paused.asReadonly();

  constructor() {
    this.apply();
    this.media?.addEventListener?.('change', (event) => {
      // An explicit choice stored by the toggle wins over the system preference.
      if (this.readStored() === null) {
        this._paused.set(event.matches);
        this.apply();
      }
    });
  }

  toggle(): void {
    this._paused.update((paused) => !paused);
    try {
      localStorage.setItem(STORAGE_KEY, String(this._paused()));
    } catch {
      // Storage may be unavailable (for example private browsing); the toggle still works.
    }
    this.apply();
  }

  private readStored(): boolean | null {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === null ? null : value === 'true';
    } catch {
      return null;
    }
  }

  private readInitial(): boolean {
    const stored = this.readStored();
    if (stored !== null) {
      return stored;
    }
    return this.media?.matches ?? false;
  }

  private apply(): void {
    const root = document.documentElement;
    root.classList.toggle('animations-paused', this._paused());
    root.classList.toggle('animations-playing', !this._paused());
  }
}
