# Home

**Status:** In Development
**Route:** `/`
**Figma:** Home — Light: Desktop `54:66`, Tablet `45:70`, Tablet Menu Open `105:1419`, Mobile `45:218`, Mobile Menu Open `45:363`. Dark: Desktop `63:76`, Tablet `66:178`, Tablet Menu Open `105:1537`, Mobile `66:419`, Mobile Menu Open `66:482`. Contact form states (Validation Errors / Sending / Success / Failure) — Light: Desktop `77:142` `77:180` `77:210` `77:242`, Tablet `78:438` `78:476` `78:506` `78:536`, Mobile `78:976` `78:1013` `78:1042` `78:1072`; Dark: Desktop `77:278` `77:295` `77:306` `77:318`, Tablet `78:570` `78:587` `78:598` `78:610`, Mobile `78:1105` `78:1121` `78:1131` `78:1142`. Experience section (#12) — Light: Desktop `98:306`, Tablet `101:646`, Mobile `101:1190`; Dark: Desktop `100:330`, Tablet `101:703`, Mobile `101:1280`. Testimonials section (#9) — Light: Desktop `121:410`, Tablet `125:1106`, Mobile `125:2056`; Dark: Desktop `125:460`, Tablet `125:1213`, Mobile `125:2163`. Projects section (#4) — Light: Desktop `148:537`, Tablet `278:1945`, Mobile `301:3783`; Dark: Desktop `163:936`, Tablet `278:2002`, Mobile `314:3277`. Projects states (One Project / Two Projects / Popup / Popup – Read More / Popup – Short Screen) — Light: Desktop `244:1918` `244:1967` `179:6128` `179:6306` `294:1835`, Tablet `278:2072` `278:2037` `282:2815` `282:3205` `292:3616`, Mobile `301:3829` — `301:4272` `306:3777` —; Dark: Desktop `244:2016` `244:2065` `220:5783` `220:5955` `297:4589`, Tablet `278:2111` `278:2127` `282:3661` `282:4051` `297:4155`, Mobile `314:3300` — `314:3316` `314:3375` —. Projects photo zoom — Light: Desktop `326:3315`, Tablet `334:6571`, Mobile `334:4299`, Mobile sideways `334:4447`; Dark: Desktop `326:3753`, Tablet `334:6989`, Mobile `334:4373`, Mobile sideways `334:4460`. Components: Project Card `163:793`, Project Popup `226:2459`, Photo Expand `326:2832`

Single-page portfolio; navigation scrolls between section anchors.

## Components

- `Navbar` → `Hero` (`#home`) → `Projects` (`#projects`) → `Experience` (`#experience`) → `Skills` (`#skills`) → `Testimonials` (`#testimonials`) → `Contact` (`#contact`) → `Footer`

## Fields and actions

- **Navbar:** links Home, Projects, Experience, Skills, Contact; "Hire Me" → `#contact`; theme toggle. Below desktop the links and Hire Me move into a menu toggle that closes on link tap.
- **Experience:** entries from `src/data/experience.ts` — company logo linking to the company site (new tab), dates with duration, role, then either project items (title + description) or bullets. Dates sit under the logo on mobile. Dotted connector between cards.
- **Testimonials:** real LinkedIn recommendations from `src/data/testimonials.ts` (photos `src/assets/testimonials/testimonialN.jpg`; Figma keeps dummy data) — quote clamped to 6 lines (5 below 600px), paragraph breaks kept, with "Read more"/"Show less" expanding the card in place, author photo (initials if none), name, role, relationship (all wrap, never truncated), LinkedIn icon; all cards share one height (the tallest card's natural height, never below 340px / 300px mobile); author row links to the person's LinkedIn (new tab). "View all recommendations on LinkedIn" → profile recommendations (new tab).
- **Testimonials strip:** scrolls sideways endlessly; pauses on hover, while a card has keyboard focus (the edge fade is also removed then), and while a card is expanded; a tap on the strip toggles pause/play. When the strip resumes (pointer leaves, focus leaves, or a tap resumes it), expanded cards collapse. A tap or click anywhere outside the strip also collapses it (a swipe or page scroll does not). With a mouse, an expanded card also collapses as soon as the pointer leaves that card; only one card is expanded at a time. The strip can also be moved by hand everywhere — swipe on touch, drag with the mouse, horizontal trackpad/wheel scroll; it pauses while being moved and resumes shortly after, looping seamlessly. A drag never counts as a tap or a click. An expanded card grows downward over the content below (incl. the "View all" link) without moving it; expand and collapse animate smoothly; no inner scrolling. Reduced motion: static, swipeable row.
- **Company logos:** separate SVG files with light and dark versions (TeaCode, DevTeamBG); DC Byte has one.
- **Theme:** stored choice in `localStorage` (`theme`) → OS preference → light. Set before paint.
- **Hero:** "View Projects" → `#projects`; "Download CV" → downloads `/Radostin_Aristotelov_CV.pdf`.
- **Contact cards:** Email (`mailto:`), Location.
- **Contact form fields:** Name (max 100), Email (max 254), Message (max 5000). All required, trimmed.
- **Contact form submit:** `POST /api/contact` → Resend email to the owner, reply-to set to the visitor → success alert, form cleared.
- **Footer:** social links; "Back to top" → `#home`.

## Errors

- **Field errors** — under each field on submit; cleared as the field becomes valid.
- **Send failure** — error alert above the form ("Something went wrong. Please try again.") on any non-OK response or network error.
- **API:** `415` non-JSON, `413` body over 16 KB, `400` invalid body or validation errors, `500` missing config or Resend failure.

## Notes

- Projects, Experience and Skills cards fade up as they scroll into view (`Reveal`); cards partly visible on load fade up right after the page loads. A head script hides them before paint only when `IntersectionObserver` exists; if the app hasn't started within 3s (JS blocked or failed), it unhides them. Always visible without JS, with reduced motion, and when printing.
- Reduced motion (`prefers-reduced-motion: reduce`): no fades, lifts, scaling, smooth scrolling or menu slide; content shows immediately.
- Anchor jumps stop below the fixed navbar (`scroll-padding-top: var(--navbar-height)`).

- Honeypot field `nx_trap` — filled → `200` with no email sent.
- Submit disabled while sending; label "Sending…".
- Env: `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`.
- Notification email "Reply" button opens Gmail compose with subject "Let's talk about your project".
- Favicon: `src/app/favicon.ico`, `icon.svg` (follows the OS colour scheme), `apple-icon.png`.
