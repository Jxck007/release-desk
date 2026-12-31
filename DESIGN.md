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

## Palette review and chart selection · 2026-12-30

The [shadcn directory](https://ui.shadcn.com/docs/directory) linked to a [registry index](https://ui.shadcn.com/r/registries.json) with **740 entries**. I scanned every name and description, then inspected shortlisted demo sites. Overlapping, case-insensitive whole-word matches included 59 for chart/graph/analytics/visualization, 38 for dashboard, 9 for calendar/timeline/Gantt/scheduling, 48 for form/input and 211 for motion or words starting with “animat”. Counts include plurals for charts, graphs, visualizations, dashboards, forms and inputs. These are search groups, not official categories. Snapshot SHA-256 was `bc51ceafec9f08af96f45963819a688b22f3635d0fec49aa27bd0d568e60ebe0`. No GraphUI or Graphs registry was listed.

| Demo reviewed | Component | Decision for Release Desk |
| --- | --- | --- |
| [Bklit UI](https://bklit.com/docs/components/bar-chart) · [accessibility](https://bklit.com/docs/accessibility) | BarChart, Grid, Bar, BarXAxis | Keep the existing MIT React implementation for four categorical status counts. Each bar shares its color with the corresponding status and legend. Text counts and keyboard exploration remain available. |
| [shadcn bar gallery](https://ui.shadcn.com/charts/bar) · [EvilCharts](https://evilcharts.com/) | Bar Chart, animated charts | A Recharts or ECharts stack would duplicate the existing engine for this comparison. |
| [dashboardcn](https://dashboardcn.com/docs/components/bar-list) · [Dashboardblocks](https://www.dashboardblocks.com/docs/blocks/chart-panel) | Bar List, Chart Panel | Ranked rows suit one metric. Our campaign rows keep views and clicks together. The period comparison panel needs historical observations we do not collect. |
| [Wingtics](https://wingtics.com/demo) | AnalyticsProvider, visitors dashboard | Provider widgets assume connected analytics. This app only has manually entered records. |
| [Kibo Mini Calendar](https://www.kibo-ui.com/components/mini-calendar) · [Gantt](https://www.kibo-ui.com/components/gantt) | MiniCalendar, MiniCalendarDays, MiniCalendarDay, MiniCalendarNavigation | Keep the MIT date strip and release rail. A release has one date, with no task durations or dependencies. |
| [coss](https://coss.com/ui/docs/components/form) | Form | Keep the existing MIT Base UI wrapper and shadcn inputs for validation and submission. |
| [Magic UI](https://magicui.design/docs/components/number-ticker) | Number Ticker | Skip counting up on reload because figures have not changed. Keep existing reduced-motion-aware chart animation. |

Only palette CSS changes in this review. No new chart engine, package, paid block or analytics connection. Both themes share coral control fills and the same slate, amber, violet and mint hue angles. Lightness adjusts for legibility. The demo status chart counts sample releases and the campaign panel excludes them. Unknown totals remain dashes.

Chromium checks covered 320, 360, 390, 430, 768 and 1440 pixels. Paired captures at 390 and 1440 show Releases and Insights. Across canvas, card, raised and hover colors, the minimum measured status text contrast was 5.35:1 in light mode and 6.41:1 in dark mode. Primary text on coral measured 8.00:1 in both. These are token pair measurements, not a claim of full WCAG conformance.

## Status chart review

[PieChart and PieSlice](https://bklit.com/docs/components/pie-chart) render a single donut by default. The four statuses partition the library, so each slice is a share of the center total. Zero counts remain in the text legend. Empty libraries show a prompt without a chart. The [multi-ring progress component](https://bklit.com/docs/components/ring-chart) would require separate goals. No such goals exist here.

[BarChart and Bar](https://bklit.com/docs/components/bar-chart) use horizontal orientation for direct comparison on one baseline. Full status names and exact values fit beside the marks. The lollipop variant would add another mark and a similar comparison mode. Both selected views use the same library-wide counts, independent of list filters. Marketing figures remain separate. They are snapshots, so neither view implies a trend.

The native Chart type selector supports arrow keys and shares the selection across Releases and Insights. The browser remembers it under `release-desk.chart` when storage is available. The app respects reduced motion and keeps the text counts available without hover. Review covered desktop and narrow mobile screenshots, zero and missing campaign values, changes of chart type, reload and chart placement next to the legend.

Source additions are the required files from the MIT [Bklit pie registry](https://bklit.com/r/pie-chart.json), checksum `8bddeae0c3091c6f3b9962e411a6c41adb77558a1def1cae8353a3533be85255` (SHA-256). They share the existing accessibility, D3 and Motion modules. See `licenses/bklit.txt`. No new package or chart engine was added.

## Sleeve review · baseline c7bca24

**Direction.** For artists scheduling songs and short films, let the selected artwork identify the release. Keep the chrome quiet, use the same type scale and status hues in both themes, and reserve movement for the item being inspected. A record slips out of a sleeve for songs. A strip of frames identifies short films. The title, format and date also appear as text.

### Audit trail

- Applied [Damir Sokolovsky's Unslop](https://github.com/heydamir/unslop/tree/86c7e48a902b3ebab404a79489efdf16ae068773/skills/unslop) (CC BY 4.0) as a manual screenshot, signs, spacing, type, copy and motion review. This is a Markdown skill. No snapshot or video installer ran.
- Applied [Paul Bakaus's Impeccable critique and audit](https://github.com/pbakaus/impeccable/tree/98b3a9d307d5e2477bac5fba66b557c8728bf3ad/.agents/skills/impeccable) (Apache 2.0) with separate visual and technical reviews. The initial visual assessment scored 16/24 on the six observable dimensions. The other dimensions needed interaction tests. No global skill installation.
- Verified the Linux x64 detector 0.1.57 against the release manifest (SHA-256 `1517e176bb5c6ffe4cbec115daf160d5bb993fc612d3fba942ab873de1eb5f3a`). Ran `impeccable detect --json` on isolated App.tsx and index.css copies before and after. Neither static scan flagged those files. For rendered checks, the default launcher failed its sandbox check. Used the CLI's CDP mode with a dedicated temporary Chromium session on the local production build at 1440 and 390 pixels.
- Reused the frontend-design identity review, UI UX Pro Max contrast and target checks, and the interaction playbook's single-action, honest data and reduced-motion checks. The existing shadcn fields, Kibo dates, coss form and Bklit charts remain in place. CSS transforms handle the sleeve interaction without another rendering dependency.

### Findings and verification

| Evidence | Change |
| --- | --- |
| The same release appeared in the banner, alert and first row. | Fold its due reminder into its artwork. Keep other alerts actionable. Keep the full list searchable. |
| Large panels framed an empty metric hint. The mobile list had curved interior seams. | Put the hint in Insights until figures exist, use a flat desktop summary and separate rows with straight lines. Group sample removal with the sample label. |
| Header art ignored the chosen cover. The first rendered scan also flagged two cyan gradients on Night Ferry. | Use the record's selected cover and draw a moonlit ferry for the sixth design. Keep the detector's silhouette warning and repeating-pattern advisory under review. They apply to the illustration and physical media details. |
| Alert styles shrank the title and washed out the artist on the first pass. | Scope those rules to the standalone alert section. Test the featured text and switch from a song to a film. |
| The ring total stayed fixed when exploring a segment. | Show its status and count at the center, preserve the visible legend and restore the total on Escape, blur or a second tap on the same segment. |

The route check used the built app under `/release-desk/` with isolated browser data. It covered both themes, chart choice and persistence, keyboard exploration, date editing, empty states, metrics, search, filters, CRUD and reduced motion across the six supported test widths. Detector hover checks are time-limited. Automated checks do not cover physical devices or replace a screen-reader review.

## Editor and calendar refinement · 2026-12-31

The owner requested a better form and calendar. Reviewed the Plane **UI libraries & interaction references** (coss UI, Kibo UI, shadcn/ui) and **UI/UX Principles & Motion — Practical Design Playbook**: persistent labels, validation beside fields, 48px actions, common grouping, restrained motion, keyboard support, and a sticky primary action that does not cover the date picker.

- [coss Select](https://coss.com/ui/docs/components/select), [Field](https://coss.com/ui/docs/components/field), and [Calendar](https://coss.com/ui/docs/components/calendar) registry files were fetched from `https://coss.com/ui/r/{select,field,calendar}.json` and retained as local components (MIT, existing coss license). Adapted only the utility import and Select internal utility exports, and styled via local tokens. Base UI handles select navigation/focus; its popup portal stays within the native modal.
- Compared [shadcn date picker](https://ui.shadcn.com/docs/components/base/date-picker) and [Kibo full calendar](https://www.kibo-ui.com/components/calendar). Coss Calendar shares one accessible month grid for the inline date picker and actual schedule view, without bringing in Kibo's additional Jotai, command and popover stack. Dependencies pinned to `@daypicker/react 10.0.3` (MIT) and `class-variance-authority 0.7.1` (Apache-2.0).
- Release records retain ISO local-calendar dates. Users can type a date or choose it on the month grid, and can close it without losing edits. Invalid titles, dates and metrics are reported at their fields; the first invalid input receives focus. The existing delete confirmation and local persistence remain unchanged.
- Calendar shows event-day markers, month navigation, Today, selected-day agenda and a date-prefilled Add release action. Existing future timeline remains; date selection now covers the full month rather than five-day steps.
- Release dashboard, charts and global filters are unchanged. Browser tests reflect the deliberate switch from native editor selects and five-day navigation to accessible components, while retaining all CRUD/persistence/filter assertions.
