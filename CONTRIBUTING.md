# Contributing

## Accessibility

This site targets **WCAG 2.2 Level AA**. Before opening a pull request:

- Run `npm run test:a11y` (Playwright + axe-core). It loads every route at desktop
  (1440×900) and mobile (390×844) widths, fails on any serious or critical axe
  violation, and checks landmarks, heading order, the skip link, canvas/svg labels,
  new-tab link announcements, keyboard navigation, reduced motion, 320px reflow and
  minimum target sizes.
- Check keyboard-only use: every interactive element must be reachable with
  Tab/Shift+Tab and operable with Enter, Space and Escape, with a visible focus
  indicator.
- Never remove a focus outline without replacing it with a focus style that has at
  least 3:1 contrast against the background.
- Body text needs at least 4.5:1 contrast; large text, focus rings and boundaries of
  controls need at least 3:1.
- Respect `prefers-reduced-motion` and the visible "Pause animations" toggle.

## Video and audio

No video or audio is used on the site today. If video or audio is added later, it must
include all of the following:

- Synchronized captions, delivered as a WebVTT track:
  `<track kind="captions" srclang="en" label="English" default>`.
- A text transcript linked right next to the media.
- No autoplay with sound.
- Visible player controls that work with the keyboard.
- Audio description or a text description whenever the visuals carry meaning.

## Contact

For any contact method offered on the site, always provide an option that works in
text (email or a form), never a phone number alone.
