import { Component, AfterViewInit, OnDestroy, signal, inject } from '@angular/core';
import { NavComponent } from './components/nav/nav.component';
import { HeroComponent } from './components/hero/hero.component';
import { AboutComponent } from './components/about/about.component';
import { ExperienceComponent } from './components/experience/experience.component';
import { ProjectsComponent } from './components/projects/projects.component';
import { PublicationsComponent } from './components/publications/publications.component';
import { FooterComponent } from './components/footer/footer.component';
import { MotionService } from './services/motion.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    NavComponent,
    HeroComponent,
    AboutComponent,
    ExperienceComponent,
    ProjectsComponent,
    PublicationsComponent,
    FooterComponent,
  ],
  template: `
    <a class="skip-link" href="#main" (click)="skipToMain($event)">Skip to main content</a>

    <button
      type="button"
      class="motion-toggle"
      [attr.aria-pressed]="motion.paused()"
      (click)="motion.toggle()"
      title="Pause or resume animations"
    >
      <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12" fill="none">
        @if (motion.paused()) {
          <path d="M3 2l7 4-7 4V2z" fill="currentColor"/>
        } @else {
          <rect x="2" y="2" width="3" height="8" fill="currentColor"/>
          <rect x="7" y="2" width="3" height="8" fill="currentColor"/>
        }
      </svg>
      <span>Pause animations</span>
    </button>

    <header>
      <app-nav></app-nav>
    </header>

    <main id="main" tabindex="-1">
      <app-hero></app-hero>
      <app-about></app-about>
      <app-experience></app-experience>
      <app-projects></app-projects>
      <app-publications></app-publications>
    </main>

    <app-footer></app-footer>

    <div class="sr-only" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
  `,
  styles: [`
    main {
      position: relative;
    }

    .motion-toggle {
      position: fixed;
      left: 16px;
      bottom: 16px;
      z-index: 150;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 36px;
      padding: 8px 14px;
      background: rgba(12, 14, 26, 0.92);
      border: 1px solid rgba(74, 142, 247, 0.8);
      border-radius: 2px;
      color: var(--text);
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 400;
      letter-spacing: 0.04em;
      cursor: pointer;
      transition: background 0.2s ease, color 0.2s ease;

      &:hover {
        background: #111428;
      }

      &[aria-pressed="true"] {
        background: var(--accent-strong);
        border-color: var(--accent-strong);
        color: #fff;
      }
    }

    @media (max-width: 480px) {
      .motion-toggle {
        left: 12px;
        bottom: 12px;
        padding: 8px 10px;
      }
    }
  `]
})
export class AppComponent implements AfterViewInit, OnDestroy {
  protected readonly motion = inject(MotionService);
  protected readonly announcement = signal('');

  private readonly sectionNames: Record<string, string> = {
    hero: 'Home',
    about: 'About',
    experience: 'Experience',
    projects: 'Projects',
    publications: 'Publications',
    accessibility: 'Accessibility',
    main: 'Main content',
  };

  private readonly onHashChange = (): void => {
    const id = window.location.hash.replace(/^#/, '') || 'hero';
    const section = document.getElementById(id);
    if (!section) {
      return;
    }
    const name = this.sectionNames[id] ?? id;
    document.title = id === 'hero'
      ? 'Joshua McKerracher — Software Engineer'
      : `${name} — Joshua McKerracher`;

    const heading = section.querySelector('h1, h2, h3') as HTMLElement | null;
    const target = heading ?? section;
    if (!target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1');
    }
    target.focus({ preventScroll: true });
    this.announcement.set(`Navigated to ${name}`);
  };

  ngAfterViewInit(): void {
    window.addEventListener('hashchange', this.onHashChange);
    if (window.location.hash) {
      this.onHashChange();
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }
  }

  ngOnDestroy(): void {
    window.removeEventListener('hashchange', this.onHashChange);
  }

  protected skipToMain(event: Event): void {
    event.preventDefault();
    const main = document.getElementById('main');
    if (!main) {
      return;
    }
    main.focus({ preventScroll: true });
    main.scrollIntoView();
    this.announcement.set('Skipped to main content');
  }
}
