# Studio redesign plan

Baseline be91b2c, Chromium at 390 and 1440. The release list competes with a duplicated schedule, a permanent format sidebar and repeated local-storage copy. The featured record barely differs from a row. Mobile stacks two sticky action rows. Calendar days give no clue where records exist. Removing edited samples has no recovery.

1. Keep Releases as the overview. Put next artwork, title, date and status together, then search and one filter for format, status and sort. Keep upcoming and past independent of workflow status. Move desktop navigation to the header. Keep one reachable Add action at each size.
2. Replace repeated schedule on desktop with actionable seven-day and overdue alerts, Bklit counts with a text equivalent and manually recorded totals. Keep detailed Insights and Kibo date browsing with a schedule. Distinguish sample records and exclude sample campaign data. Show unknown separately from zero.
3. Keep row-to-editor, artwork choice, notes, dates, manual views/clicks, validation, save, delete confirmation, filter reset, sample removal with recovery, storage errors, local persistence and theme choice. No external data services.
4. Use a warm, illustrated record sleeve as the focal surface, neutral tonal layers elsewhere, consistent Lucide strokes, persistent labels, keyboard focus, 48px controls and reduced motion. Check both themes at 320, 360, 390, 430, 768 and 1440, including dialogs, empty states and long titles.
5. Run lint, model cases, build, Playwright and review actual Chromium captures. Deliver a review branch only. Leave deployment and assessment to the owner.

## Sources and decisions

Guidance was checked out in a temporary task directory and read as Markdown. No global agents were installed or third-party skill scripts executed.

- [Anthropic frontend-design, 719bc4d](https://github.com/anthropics/skills/tree/719bc4d/skills/frontend-design) informed the original illustrated lake and sleeve, Manrope typography and music-specific identity.
- [Impeccable, 98b3a9d](https://github.com/pbakaus/impeccable/tree/98b3a9d/.agents/skills/impeccable) supplied the cognitive load critique. Compared Chromium captures, removed the duplicate workspace rail and tightened the single-alert action to give title and deadline.
- [UI UX Pro Max, c5bf3c9](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/c5bf3c9/.claude/skills/ui-ux-pro-max) informed contrast checks, safe areas, touch sizing and reduced motion.
- [UI Skills registry, 57ab9d0](https://github.com/ibelick/ui-skills/blob/57ab9d0/src/data/registry.ts) led to [fixing-accessibility and fixing-motion-performance, 301548b](https://github.com/ibelick/skills/tree/301548b/skills). Kept native modal focus handling, checked Escape focus return, used transform and opacity for entrances.
- [Spotify](https://github.com/VoltAgent/awesome-design-md/blob/990a5dc/design-md/spotify/DESIGN.md) informed cover prominence and bold titles. [Linear](https://github.com/VoltAgent/awesome-design-md/blob/990a5dc/design-md/linear.app/DESIGN.md) informed surface separation and restrained dividers.
- shadcn CLI 4.24.1 installed locally. Reviewed MIT and registry source, then generated [Input](https://ui.shadcn.com/r/styles/new-york-v4/input.json) and [Textarea](https://ui.shadcn.com/r/styles/new-york-v4/textarea.json) via local JSON with cn resolved to the existing utility. Used in search and record editing. Retained the original Bklit bar chart, Kibo Mini Calendar and coss Form with existing notices. Added event indicators and synchronized selection on calendar paging. No additional animation library needed.
- Local Manrope via Fontsource 6.0.0, license in licenses/. Lucide icons throughout. The landscape is original SVG artwork with palette variants. Campaign bars share one scale across recorded figures. Missing values display a dash. Sample records affect the visible schedule and workflow counts only.

## Verification

The original Playwright suite covers CRUD, reload, status, filtering, search, theme, calendar, manual figures and sample reset. The studio suite adds calendar boundaries, zero versus missing, sample exclusion, focus restoration, alert editing and calendar selection. It checks overflow across six widths in both themes and runs axe WCAG A/AA rules at desktop width on five states per theme. An early chart role conflicted with keyboard descendants. The revised group preserves the chart's own semantics. Automated checks cannot establish full WCAG conformance.

Manual Chromium smoke at /release-desk/ on a local static server exercised the production build at 320px with motion, a maximum-length title and persisted campaign figures. Review screenshots are generated under test-results. No deployment is required.
