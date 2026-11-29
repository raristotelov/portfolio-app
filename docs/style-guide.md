# Style guide

Source of truth: `src/styles/_variables.scss`, mirrored by the Figma `Colors` collection.

## Colours

| Token                 | Light              | Dark                     | Use                         |
| --------------------- | ------------------ | ------------------------ | --------------------------- |
| `--background`        | `#f2f2f2`          | `#0b0d12`                | page                        |
| `--surface`           | `#ffffff`          | `#13161d`                | cards, bars                 |
| `--surface-light`     | `#e8e8e8`          | `#1c2029`                | raised surface              |
| `--surface-muted`     | `#f3f4f6`          | `#1a1d24`                | muted fill                  |
| `--accent`            | `#0055ff`          | `#3d7bff`                | links, accent text          |
| `--accent-hover`      | `#0044cc`          | `#2f6bf0`                | accent hover                |
| `--accent-lighter`    | `#ebf0ff`          | `#16223d`                | accent tint                 |
| `--accent-fill`       | `#0055ff`          | `#2563eb`                | filled buttons (white text) |
| `--accent-fill-hover` | `#0044cc`          | `#1d4ed8`                | filled button hover         |
| `--text-primary`      | `#0a0f1c`          | `#f3f4f6`                | body text                   |
| `--text-secondary`    | `#6b7280`          | `#9ca3af`                | secondary text              |
| `--text-dark-soft`    | `#1a2038`          | `#e5e7eb`                | soft headings               |
| `--text-strong`       | `#374151`          | `#d1d5db`                | strong labels               |
| `--border-strong`     | `#d1d5db`          | `#2e3440`                | inputs, outlines            |
| `--border-subtle`     | `rgba(0,0,0,0.05)` | `rgba(255,255,255,0.08)` | card borders                |
| `--static-white`      | `#ffffff`          | `#ffffff`                | content on colour           |
| `--error`             | `#dc2626`          | `#f87171`                | errors                      |
| `--success`           | `#15803d`          | `#4ade80`                | success                     |
| `--hero-gradient-end` | `#f8f9fc`          | `#0f1218`                | hero gradient               |

- `--surface` darkens in dark mode; `--static-white` never does.
- `--shadow-card` — `0 8px 24px rgba(0,0,0,0.06)`, card hover shadow; same in both modes.

## Typography

- **Sans:** Sora — 300, 400, 600, 700, 800 (`--font-sans`).
- **Mono:** JetBrains Mono — 400, 500, 700 (`--font-mono`).
- Only weights Figma has; no local-only fonts.

## Layout

- `--navbar-height` — 88px, 78px below 1280. Sets the navbar height and `scroll-padding-top`, so anchor jumps clear the fixed navbar.

## Mixins

`src/styles/_mixins.scss`:

- **Breakpoints:** `mobile`, `tablet`, `tablet-up`, `below-desktop`, `desktop`.
- **Motion:** `motion-allowed` and `reduced-motion` wrap the `prefers-reduced-motion` queries; `fade-up` applies the hidden start state and animation only when motion is allowed; `fade-up-keyframes` defines `fadeUp`.
- **Cards:** `card-hover-lift` — shared card hover (lift, shadow, optional accent border share).
- **Utility:** `visually-hidden`.
