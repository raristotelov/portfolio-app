# Tech stack

## Stack

- **Framework:** Next.js 16 (App Router) + React 19.
- **Language:** TypeScript, strict mode.
- **Styling:** SASS modules, colocated with components. Global tokens and base styles in `src/styles/`.
- **Fonts:** Sora and JetBrains Mono via `next/font/google`.
- **Icons:** `react-icons`; skill and company logos are SVG files in `src/assets/`, statically imported so builds serve them with hashed, long-cached URLs.
- **Analytics:** PostHog (`posthog-js`), production only, enabled when `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST` are set.
- **Email:** Resend, sent from the `/api/contact` route; template rendered with `react-dom/server`.
- **Testing:** Jest + React Testing Library, colocated with components; jsdom and node projects.
- **Lint / format:** ESLint + Prettier per the defaults; `lint` fails on any warning.
- **Dark mode:** yes — follows the OS, overridable by a Navbar switch.

## Structure

```
src/
├── app/          # layout, page, providers, icons, api/contact
├── assets/       # statically imported SVGs (experience logos, skill icons)
├── components/
│   ├── features/ # page sections, Navbar, Footer
│   └── ui/       # shared primitives
├── constants/    # nav links, contact, theme, email theme
├── data/         # section content (profile, projects, skills, socials)
├── emails/       # email templates
├── hooks/        # useContactForm, useTheme
├── lib/          # contact validation and email, theme helpers
├── styles/       # _variables, _mixins, _reset, _globals → main.scss
└── types/        # shared types
```

- Every component is a folder with `Component.tsx`, `Component.module.scss` and `index.ts`.

## Exceptions to the defaults

- **No database / Supabase** — one API route, no persistence.
- **No Cypress** — no flows complex enough to need e2e.
- **Unit tests only for components with behaviour** — presentational components have none.
- **`assets/`, `data/` and `emails/` folders** — not in the default layout.
