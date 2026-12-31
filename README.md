# Release Desk

A local-first release tracker for an independent music and short-film studio. The prototype organizes upcoming and past release dates, with search, media/status filters, sorting, an editable release list, date navigation, useful status counts, and due-soon or overdue schedule alerts.

## Run locally

Requires Node.js 24 and npm.

```sh
npm ci
npm run dev
npm run build
npx playwright install chromium
npm test
```

The production output is static in `dist/`; no server, keys, database or accounts are required. The example slate contains six fictional releases. Remove samples to start from an empty workspace. The example dates are seeded relative to the first visit to keep the demo relevant. Upcoming/past is determined by local calendar date, independently of editorial status. Status graphs derive from records; marketing views and clicks are manually entered and sample metrics are excluded from real totals. Schedule alerts only appear in-app; no push, external analytics or tracking.

## Interaction

- Search by title, artist, format or status. One Filter action next to search opens a labeled sheet with format, status, sort, reset and apply.
- Add or edit a release with labeled controls, a keyboard-accessible select and date picker, and inline validation; delete only after confirmation.
- Calendar includes a full month picker with planned-release indicators, date-specific agenda, a Today shortcut, and a future date rail.
- Insights includes status breakdown, due-soon/overdue alerts and manual campaign totals.
- Mobile-first list with 48px controls, sticky actions and reduced motion. Dark/light preference is stored on the device.
- Local data stays in browser storage; no encryption or backup is implied. Clearing site data removes it. Storage failures are surfaced.

## Stack & references

React, TypeScript, Vite, Tailwind CSS, Lucide icons. Design explored using Google Stitch Agent and VoltAgent's Awesome Design MD Spotify/Linear analyses as inspiration; no proprietary logo or fonts copied. The six cover artworks are original SVG and CSS compositions, not copyrighted album art.

**Actual open-source components**: Bklit UI bar chart + its registry dependencies (MIT), coss UI Form, Field, Select and Calendar (MIT; Base UI and DayPicker), replacing the earlier Kibo Mini Calendar (MIT). Copyright/license notices are in `licenses/`. Neither external analytics nor paid AI providers are needed.

AI-assisted prototype development. The studio, artists, releases and metrics are fictional. The implementation is not a hosted multi-user service.

See [the design plan and review](DESIGN.md) for the shadcn components, sources, interactions and verification scope.
