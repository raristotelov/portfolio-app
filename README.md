# Portfolio App

A single-page personal portfolio site built with Next.js.

## Tech stack

- Next.js 16 (App Router) + React 19
- TypeScript (strict)
- SASS modules
- PostHog analytics
- Resend (contact form email)
- Jest + React Testing Library
- ESLint + Prettier

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Fill in `.env.local`:

- `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` — analytics; only runs in production builds.
- `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL` — contact form; without them the form returns an error. The from address must be on a domain verified in Resend.

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Script                 | Does                                   |
| ---------------------- | -------------------------------------- |
| `npm run dev`          | Start the dev server                   |
| `npm run build`        | Production build                       |
| `npm run start`        | Serve the production build             |
| `npm run lint`         | ESLint — fails on any error or warning |
| `npm run format`       | Format every file with Prettier        |
| `npm run format:check` | Check formatting without writing       |
| `npm test`             | Run the unit tests                     |

## Project structure

```
src/
├── app/          # layout, page, providers, icons, api/contact
├── components/
│   ├── features/ # page sections, Navbar, Footer
│   └── ui/       # shared primitives
├── constants/    # site structure, contact, theme
├── data/         # section content
├── emails/       # email templates
├── hooks/        # shared hooks
├── lib/          # validation, email and theme helpers
├── styles/       # global tokens, mixins and base styles
└── types/        # shared types
```

More in [`docs/`](./docs/README.md).
