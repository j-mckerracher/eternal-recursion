import { Component, HostListener, ElementRef, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-nav',
  standalone: true,
  imports: [CommonModule],
  template: `
    <nav [class.scrolled]="isScrolled()" [class.menu-open]="menuOpen()" aria-label="Main">
      <div class="nav-inner">
        <a href="#hero" class="nav-logo" (click)="closeMenu()" aria-label="JM — Joshua McKerracher, home">
          <span class="logo-jm">JM</span>
          <span class="logo-dot" aria-hidden="true"></span>
        </a>

        <button
          #menuToggle
          type="button"
          class="hamburger"
          [class.open]="menuOpen()"
          (click)="toggleMenu()"
          [attr.aria-expanded]="menuOpen()"
          aria-controls="primary-nav"
          [attr.aria-label]="menuOpen() ? 'Close menu' : 'Open menu'"
        >
          <span></span><span></span><span></span>
        </button>

        <ul #navLinks id="primary-nav" class="nav-links" [class.open]="menuOpen()">
          @for (link of links; track link.href) {
            <li>
              <a [href]="link.href" (click)="onNavLinkClick()">
                <span class="link-index" aria-hidden="true">{{ link.index }}</span>
                {{ link.label }}
              </a>
            </li>
          }
          <li>
            <a href="mailto:mckerracher@gmail.com" class="nav-cta" (click)="closeMenu(true)">
              Contact
            </a>
          </li>
        </ul>
      </div>
    </nav>
  `,
  styles: [`
    nav {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 100;
      padding: 24px clamp(24px, 5vw, 60px);
      transition: background 0.4s ease, padding 0.4s ease, backdrop-filter 0.4s ease;
    }

    nav.scrolled {
      padding: 16px clamp(24px, 5vw, 60px);
      border-bottom: 1px solid rgba(255,255,255,0.04);
    }

    nav.scrolled::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      background: rgba(7, 8, 15, 0.85);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      pointer-events: none;
    }

    .nav-inner {
      max-width: 1160px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .nav-logo {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 24px;
      padding: 4px 0;
      text-decoration: none;
    }

    .logo-jm {
      font-family: 'Cormorant Garamond', serif;
      font-size: 1.4rem;
      font-weight: 500;
      color: #e8e2d6;
      letter-spacing: 0.05em;
      line-height: 1;
    }

    .logo-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #4a8ef7;
      margin-top: 2px;
    }

    .nav-links {
      display: flex;
      align-items: center;
      gap: 36px;
      list-style: none;
    }

    .nav-links a {
      font-family: 'DM Sans', sans-serif;
      font-size: 0.82rem;
      font-weight: 400;
      color: #9aa0b0;
      letter-spacing: 0.02em;
      transition: color 0.2s ease;
      position: relative;
      display: flex;
      align-items: baseline;
      gap: 6px;
      min-height: 24px;
      padding: 4px 0;
      text-decoration: none;

      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 0;
        width: 0;
        height: 1px;
        background: #4a8ef7;
        transition: width 0.25s ease;
      }

      &:hover,
      &:focus-visible {
        color: #e8e2d6;
        &::after { width: 100%; }
      }
    }

    .link-index {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.6rem;
      font-weight: 300;
      color: #4a8ef7;
    }

    .nav-cta {
      font-family: 'DM Sans', sans-serif !important;
      font-size: 0.78rem !important;
      font-weight: 500 !important;
      color: #4a8ef7 !important;
      border: 1px solid rgba(74, 142, 247, 0.8) !important;
      padding: 8px 20px !important;
      border-radius: 2px !important;
      letter-spacing: 0.04em !important;
      transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease !important;

      &::after { display: none !important; }

      &:hover,
      &:focus-visible {
        background: #2563eb !important;
        color: #fff !important;
        border-color: #2563eb !important;
      }
    }

    .hamburger {
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 5px;
      min-width: 44px;
      min-height: 44px;
      cursor: pointer;
      background: none;
      border: none;
      padding: 8px;
      z-index: 101;

      span {
        display: block;
        width: 24px;
        height: 1.5px;
        background: #e8e2d6;
        transition: transform 0.3s ease, opacity 0.3s ease;
      }

      &.open {
        span:nth-child(1) { transform: translateY(6.5px) rotate(45deg); }
        span:nth-child(2) { opacity: 0; }
        span:nth-child(3) { transform: translateY(-6.5px) rotate(-45deg); }
      }
    }

    @media (max-width: 768px) {
      .hamburger { display: flex; }

      .nav-links {
        position: fixed;
        inset: 0;
        flex-direction: column;
        justify-content: center;
        gap: 32px;
        background: rgba(7, 8, 15, 0.98);
        backdrop-filter: blur(20px);
        transform: translateX(100%);
        visibility: hidden;
        transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);

        &.open {
          transform: translateX(0);
          visibility: visible;
        }

        a {
          font-size: 1.1rem;
        }
      }
    }
  `]
})
export class NavComponent {
  @ViewChild('menuToggle') menuToggle?: ElementRef<HTMLButtonElement>;
  @ViewChild('navLinks') navLinks?: ElementRef<HTMLUListElement>;

  isScrolled = signal(false);
  menuOpen = signal(false);

  links = [
    { href: '#about', label: 'About', index: '01' },
    { href: '#experience', label: 'Experience', index: '02' },
    { href: '#projects', label: 'Projects', index: '03' },
    { href: '#publications', label: 'Publications', index: '04' },
  ];

  @HostListener('window:scroll')
  onScroll() {
    this.isScrolled.set(window.scrollY > 40);
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && this.menuOpen()) {
      this.closeMenu(true);
    }
  }

  toggleMenu(): void {
    const open = !this.menuOpen();
    this.menuOpen.set(open);
    if (open) {
      setTimeout(() => {
        const firstLink = this.navLinks?.nativeElement.querySelector('a');
        firstLink?.focus();
      });
    } else {
      this.focusToggle();
    }
  }

  onNavLinkClick(): void {
    this.closeMenu();
  }

  closeMenu(returnFocus?: boolean): void {
    if (!this.menuOpen()) {
      return;
    }
    this.menuOpen.set(false);
    if (returnFocus) {
      this.focusToggle();
    }
  }

  private focusToggle(): void {
    this.menuToggle?.nativeElement.focus();
  }
}
