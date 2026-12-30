import { Input } from './components/ui/input'
import { Textarea } from './components/ui/textarea'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Activity,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  AudioLines,
  Film,
  Gauge,
  LibraryBig,
  ListMusic,
  Moon,
  Music2,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  Trash2,
  X,
} from 'lucide-react'
import { Form } from './vendor/coss-form'
import {
  MiniCalendar,
  MiniCalendarDay,
  MiniCalendarDays,
  MiniCalendarNavigation,
} from './vendor/kibo-mini-calendar'
import { BarChart } from './charts/bar-chart'
import { Bar } from './charts/bar'
import { BarXAxis } from './charts/bar-x-axis'
import { Grid } from './charts/grid'
import {
  DEFAULT_FILTERS,
  STATUSES,
  TYPES,
  STORAGE,
  daysUntil,
  demoReleases,
  filterReleases,
  formatDate,
  loadReleases,
  summarize,
  todayISO,
  validDate,
} from './model'
import type { Filters, MediaType, Release, Status } from './model'

type Page = 'releases' | 'calendar' | 'insights'
type Modal = 'filter' | 'release' | 'delete' | null
type Theme = 'dark' | 'light'
const short = (s: string) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(s + 'T12:00:00Z'))
const statClass = (s: Status) => s.toLowerCase().replace(/ /g, '-')
const statusColors = [
  'var(--draft)',
  'var(--production)',
  'var(--scheduled)',
  'var(--released)',
]
function getTheme(): Theme {
  try {
    const t = localStorage.getItem('release-desk.theme')
    if (t === 'dark' || t === 'light') return t
  } catch {
    /* optional */
  }
  return window.matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark'
}
function Cover({ n, large = false }: { n: number; large?: boolean }) {
  return (
    <div
      className={'cover cover-' + n + (large ? ' cover-large' : '')}
      aria-hidden="true"
    >
      <span />
      <i />
      <b />
    </div>
  )
}
function dueLabel(r: Release) {
  const n = daysUntil(r.date)
  return n < 0
    ? 'Overdue'
    : n === 0
      ? 'Due today'
      : n === 1
        ? 'Due tomorrow'
        : 'Due in ' + n + ' days'
}
function StatusLabel({ status }: { status: Status }) {
  return <span className={'status-label ' + statClass(status)}>{status}</span>
}
function ReleaseRow({
  release: r,
  open,
}: {
  release: Release
  open: () => void
}) {
  return (
    <button
      className="release-row"
      onClick={open}
      aria-label={'Edit ' + r.title}
    >
      <Cover n={r.cover} />
      <span className="release-name">
        <strong>{r.title}</strong>
        <span>
          {r.artist || r.type}
          {r.sample ? ' · Sample' : ''}
        </span>
      </span>
      <span className="row-format">
        {r.type === 'Song' ? <Music2 size={16} /> : <Film size={16} />}
        {r.type}
      </span>
      <span className="row-date">{formatDate(r.date)}</span>
      <span className="mobile-meta">
        {r.type} · {formatDate(r.date)}
      </span>
      <StatusLabel status={r.status} />
      <ChevronRight className="row-arrow" aria-hidden="true" size={16} />
    </button>
  )
}
function Section({
  label,
  rows,
  open,
}: {
  label: string
  rows: Release[]
  open: (r: Release) => void
}) {
  return (
    <section className="release-section" aria-label={label}>
      <div className="section-heading">
        <h2>{label}</h2>
        <span>
          {rows.length} {rows.length === 1 ? 'release' : 'releases'}
        </span>
      </div>
      {rows.length > 0 ? (
        <div key={rows.map((r) => r.id).join(',')} className="release-list">
          <div className="row-head">
            <span />
            <span>Release</span>
            <span>Format</span>
            <span>Date</span>
            <span>Status</span>
            <span />
          </div>
          {rows.map((r) => (
            <ReleaseRow key={r.id} release={r} open={() => open(r)} />
          ))}
        </div>
      ) : (
        <p className="quiet-empty">No {label.toLowerCase()} releases match.</p>
      )}
    </section>
  )
}
function Sheet({
  title,
  children,
  onClose,
  kind,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  kind: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    const prior = document.activeElement as HTMLElement | null
    d?.showModal()
    return () => {
      d?.close()
      prior?.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={'sheet ' + kind}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="sheet-inner">
        <header>
          <h2 id="dialog-title">{title}</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
function StatusChart({ rows }: { rows: Release[] }) {
  const s = useMemo(() => summarize(rows), [rows])
  const chart = useMemo(
    () =>
      s.status.map((r, i) => ({
        ...r,
        label: ['Draft', 'Prod.', 'Sched.', 'Released'][i],
        color: statusColors[i],
      })),
    [s],
  )
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <section className="status-card">
      <div className="section-heading">
        <h2>Release breakdown</h2>
        <span>{s.total} total</span>
      </div>
      {!rows.length ? (
        <p className="quiet-empty">Add a release to see its status here.</p>
      ) : (
        <div
          className="status-graph"
          role="group"
          aria-label="Release counts by status"
        >
          <BarChart
            className="h-full"
            aspectRatio="auto"
            data={chart}
            xDataKey="label"
            animationDuration={reduce ? 0 : 650}
            yDomainTween={!reduce}
            margin={{ top: 10, right: 10, bottom: 25, left: 12 }}
          >
            <Grid horizontal />
            <Bar
              dataKey="count"
              colorKey="color"
              fill="var(--accent)"
              lineCap={5}
            />
            <BarXAxis />
          </BarChart>
        </div>
      )}
      <ul className="legend">
        {s.status.map((r, i) => (
          <li key={r.name}>
            <span className="key-dot" style={{ background: statusColors[i] }} />
            <span>{r.name}</span>
            <strong>{r.count}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}
function ScheduleRail({
  rows,
  select,
}: {
  rows: Release[]
  select: (r: Release) => void
}) {
  const upcoming = filterReleases(rows, '', DEFAULT_FILTERS).upcoming
  return (
    <section className="schedule-card">
      <div className="section-heading">
        <h2>Schedule</h2>
        <CalendarDays size={17} />
      </div>
      {upcoming.length ? (
        <ol className="rail">
          {upcoming.slice(0, 6).map((r) => (
            <li key={r.id}>
              <button className="rail-row" onClick={() => select(r)}>
                <span className="calendar-date">{short(r.date)}</span>
                <span>
                  <strong>{r.title}</strong>
                  <small>
                    {r.type} · {r.status}
                  </small>
                </span>
                <ChevronRight size={15} />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="quiet-empty">No upcoming releases.</p>
      )}
    </section>
  )
}
function KiboCalendar({
  rows,
  open,
}: {
  rows: Release[]
  open: (r: Release) => void
}) {
  const [date, setDate] = useState<Date>(() => new Date())
  const iso = todayISO(date)
  const matches = rows.filter((r) => r.date === iso)
  return (
    <section className="calendar-panel">
      <div className="section-heading">
        <h2>Browse dates</h2>
        <span>Choose a day</span>
      </div>
      <MiniCalendar
        defaultStartDate={date}
        onStartDateChange={(d) => d && setDate(d)}
        value={date}
        onValueChange={(d) => d && setDate(d)}
        days={5}
        className="mini-calendar"
      >
        <MiniCalendarNavigation
          direction="prev"
          aria-label="Previous five days"
        />
        <MiniCalendarDays>
          {(d) => (
            <MiniCalendarDay
              key={todayISO(d)}
              date={d}
              className={
                rows.some((r) => r.date === todayISO(d)) ? 'has-event' : ''
              }
              aria-label={
                formatDate(todayISO(d)) +
                (rows.some((r) => r.date === todayISO(d))
                  ? ', releases planned'
                  : '')
              }
              aria-pressed={todayISO(d) === iso}
            />
          )}
        </MiniCalendarDays>
        <MiniCalendarNavigation direction="next" aria-label="Next five days" />
      </MiniCalendar>
      <p key={iso} aria-live="polite" className="date-caption">
        {formatDate(iso)}
      </p>
      {matches.length ? (
        matches.map((r) => (
          <ReleaseRow key={r.id} release={r} open={() => open(r)} />
        ))
      ) : (
        <p className="quiet-empty">No releases on this date.</p>
      )}
    </section>
  )
}
function Marketing({
  rows,
  open,
}: {
  rows: Release[]
  open?: (r: Release) => void
}) {
  const s = summarize(rows)
  const campaigns = rows.filter(
    (r) => !r.sample && (r.views !== null || r.clicks !== null),
  )
  const max = campaigns.reduce(
    (n, r) => Math.max(n, r.views ?? 0, r.clicks ?? 0),
    1,
  )
  return (
    <section className="marketing-card">
      <div className="section-heading">
        <h2>Campaign totals</h2>
        <span>Manual</span>
      </div>
      <div className="marketing-numbers">
        <div>
          <span>Views</span>
          <strong>
            {s.manualViewRecords ? s.manualViews.toLocaleString() : '—'}
          </strong>
        </div>
        <div>
          <span>Clicks</span>
          <strong>
            {s.manualClickRecords ? s.manualClicks.toLocaleString() : '—'}
          </strong>
        </div>
      </div>
      <p>Samples excluded. Edit a release to enter figures.</p>
      {open &&
        campaigns.map((r) => (
          <button className="campaign" key={r.id} onClick={() => open(r)}>
            <strong>{r.title}</strong>
            {(['views', 'clicks'] as const).map((k) => (
              <span key={k}>
                {k === 'views' ? 'Views' : 'Clicks'}
                <i aria-hidden="true">
                  <b style={{ width: (100 * (r[k] ?? 0)) / max + '%' }} />
                </i>
                {r[k]?.toLocaleString() ?? '—'}
              </span>
            ))}
          </button>
        ))}
    </section>
  )
}
const blankRelease = (): Release => ({
  id: '',
  title: '',
  artist: '',
  type: 'Song',
  date: todayISO(),
  status: 'Draft',
  notes: '',
  cover: 0,
  views: null,
  clicks: null,
  sample: false,
})
export default function App() {
  const [removed, setRemoved] = useState<Release[]>([])
  const [day, setDay] = useState(todayISO)
  useEffect(() => {
    const id = setInterval(() => setDay(todayISO()), 30000)
    return () => clearInterval(id)
  }, [])
  const [initial] = useState(loadReleases)
  const [rows, setRows] = useState(initial.releases),
    [storageError, setStorageError] = useState(initial.error),
    [theme, setTheme] = useState<Theme>(getTheme),
    [page, setPage] = useState<Page>('releases'),
    [query, setQuery] = useState(''),
    [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS),
    [draftFilters, setDraftFilters] = useState<Filters>(DEFAULT_FILTERS),
    [modal, setModal] = useState<Modal>(null),
    [selected, setSelected] = useState<Release>(blankRelease),
    [formError, setFormError] = useState(''),
    [message, setMessage] = useState(''),
    [showChart, setShowChart] = useState(false),
    [showSchedule, setShowSchedule] = useState(false)
  const summary = useMemo(() => summarize(rows, day), [rows, day])
  const visible = useMemo(
    () => filterReleases(rows, query, filters, day),
    [rows, query, filters, day],
  )
  const next = filterReleases(rows, '', DEFAULT_FILTERS).upcoming[0]
  const active =
    Number(filters.type !== 'All') +
    Number(filters.status !== 'All') +
    Number(filters.sort !== 'Date')
  const hasSamples = rows.some((r) => r.sample)
  useEffect(() => {
    if (initial.error) return
    try {
      if (localStorage.getItem(STORAGE) === null)
        localStorage.setItem(STORAGE, JSON.stringify(initial.releases))
    } catch {
      setStorageError(
        'Browser storage is unavailable. Changes are present for this session only.',
      )
    }
  }, [initial])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('release-desk.theme', theme)
    } catch {
      /* optional */
    }
  }, [theme])
  const persist = (newRows: Release[]) => {
    setRows(newRows)
    if (initial.error) return
    try {
      localStorage.setItem(STORAGE, JSON.stringify(newRows))
      setStorageError(null)
    } catch {
      setStorageError(
        'Browser storage is unavailable. Changes are present for this session only.',
      )
    }
  }
  useEffect(() => {
    if (!message) return
    const t = window.setTimeout(() => setMessage(''), 4500)
    return () => clearTimeout(t)
  }, [message])
  function open(r?: Release) {
    setSelected(r ? { ...r } : blankRelease())
    setFormError('')
    setModal('release')
  }
  function openFilter() {
    setDraftFilters({ ...filters })
    setModal('filter')
  }
  function close() {
    setModal(null)
    setFormError('')
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const clean = {
      ...selected,
      title: selected.title.trim(),
      artist: selected.artist.trim(),
    }
    if (!clean.title || !validDate(clean.date)) {
      setFormError('Enter a release title and a valid date.')
      return
    }
    if (
      [clean.views, clean.clicks].some(
        (x) => x !== null && (!Number.isSafeInteger(x) || x < 0),
      )
    ) {
      setFormError('Metrics must be non-negative whole numbers.')
      return
    }
    const r = { ...clean, id: clean.id || crypto.randomUUID() }
    persist(clean.id ? rows.map((x) => (x.id === r.id ? r : x)) : [...rows, r])
    if (!clean.id) {
      clear()
      setPage('releases')
    }
    setMessage(clean.id ? 'Release updated.' : 'Release added.')
    close()
  }
  function deleteRelease() {
    persist(rows.filter((r) => r.id !== selected.id))
    setMessage('Release deleted.')
    close()
  }
  const navs: [Page, string, typeof LibraryBig][] = [
    ['releases', 'Releases', LibraryBig],
    ['calendar', 'Calendar', CalendarDays],
    ['insights', 'Insights', Activity],
  ]
  const alerts = summary.due.length > 0 && (
    <section className="alert-panel">
      <h2>
        <Bell size={19} />
        Schedule alerts
      </h2>
      {summary.due.map((r) => (
        <button key={r.id} className="rail-row" onClick={() => open(r)}>
          <Cover n={r.cover} />
          <span>
            <strong>{r.title}</strong>
            <small>
              {dueLabel(r)} · {short(r.date)}
            </small>
          </span>
          <ChevronRight size={18} />
        </button>
      ))}
    </section>
  )
  const clear = () => {
    setQuery('')
    setFilters(DEFAULT_FILTERS)
  }
  return (
    <div className="app">
      <header className="topbar">
        <button
          className="wordmark"
          aria-label="Release Desk home"
          onClick={() => setPage('releases')}
        >
          <span className="logo-mark">
            <AudioLines size={25} />
          </span>
          Release Desk
        </button>
        <nav aria-label="Workspace">
          {navs.map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => {
                setPage(id)
                window.scrollTo(0, 0)
              }}
              aria-current={page === id ? 'page' : undefined}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <div className="top-right">
          <span>{storageError ? 'Session only' : 'Saved on this device'}</span>
          <button
            className="icon-btn theme-toggle"
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </div>
      </header>
      <div className={'shell page-' + page}>
        <main key={page} className="workspace">
          <div className="workspace-heading">
            <div>
              <h1>
                {page === 'releases'
                  ? 'Releases'
                  : page === 'calendar'
                    ? 'Calendar'
                    : 'Insights'}
              </h1>
            </div>
            <button className="primary desktop-add" onClick={() => open()}>
              <Plus size={19} /> Add release
            </button>
          </div>
          {storageError && (
            <div role="alert" className="warning">
              <CircleAlert size={18} />
              {storageError}
            </div>
          )}
          {hasSamples && (
            <div className="sample-note">
              <span>Includes sample releases</span>
              <button
                onClick={() => {
                  setRemoved(rows.filter((r) => r.sample))
                  persist(rows.filter((r) => !r.sample))
                }}
              >
                Remove samples
              </button>
            </div>
          )}
          {removed.length > 0 && (
            <div className="sample-note">
              Samples removed
              <button
                onClick={() => {
                  persist([...rows, ...removed])
                  setRemoved([])
                }}
              >
                Undo
              </button>
            </div>
          )}
          {page === 'releases' && (
            <>
              {next && (
                <button
                  className={'featured art-' + next.cover}
                  onClick={() => open(next)}
                >
                  <div className="featured-info">
                    <p>
                      <CalendarDays size={16} /> Next up ·{' '}
                      {formatDate(next.date)}
                    </p>
                    <h2>{next.title}</h2>
                    <small>
                      {next.artist || next.type} · {next.status}
                    </small>
                  </div>
                  <ArrowUpRight size={22} className="feature-arrow" />
                </button>
              )}
              {summary.due.length > 0 && (
                <button
                  className="due-banner"
                  onClick={() =>
                    summary.due.length === 1
                      ? open(summary.due[0])
                      : setPage('insights')
                  }
                >
                  <Bell size={18} />
                  {summary.due.length === 1 && (
                    <strong>{summary.due[0].title}</strong>
                  )}
                  {summary.due.length === 1
                    ? dueLabel(summary.due[0])
                    : summary.due.length + ' schedule alerts'}
                  <ChevronRight size={18} />
                </button>
              )}
              <div className="searchbar">
                <div className="search-field">
                  <Search size={21} />
                  <Input
                    aria-label="Search releases"
                    placeholder="Search releases…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {query && (
                    <button
                      aria-label="Clear search"
                      onClick={() => setQuery('')}
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>
                <button className="filter-btn" onClick={openFilter}>
                  <SlidersHorizontal size={19} />
                  Filter{active > 0 ? ' (' + active + ')' : ''}
                </button>
              </div>
              {!visible.upcoming.length && !visible.past.length ? (
                <div className="empty-state">
                  <ListMusic size={36} />
                  <h2>
                    {rows.length
                      ? 'No releases match'
                      : 'Your next release starts here'}
                  </h2>
                  <p>
                    {rows.length
                      ? 'Try clearing the search and filters.'
                      : 'Add a song or short film to build your schedule.'}
                  </p>
                  <button
                    className="primary"
                    onClick={rows.length ? clear : () => open()}
                  >
                    {rows.length ? 'Reset filters' : 'Add release'}
                  </button>
                  {!rows.length && (
                    <button
                      className="text-btn"
                      onClick={() => {
                        persist(demoReleases())
                        setRemoved([])
                      }}
                    >
                      Restore sample releases
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <Section
                    label="Upcoming"
                    rows={visible.upcoming}
                    open={open}
                  />
                  <Section label="Past" rows={visible.past} open={open} />
                </>
              )}
              <div className="mobile-overviews">
                <button
                  className="expand-overview"
                  onClick={() => setShowChart(!showChart)}
                  aria-expanded={showChart}
                >
                  <span>Release breakdown</span>
                  <span>
                    {summary.total} total <ChevronDown size={17} />
                  </span>
                </button>
                {showChart && <StatusChart rows={rows} />}
                <button
                  className="expand-overview"
                  onClick={() => setShowSchedule(!showSchedule)}
                  aria-expanded={showSchedule}
                >
                  <span>Upcoming timeline</span>
                  <ChevronDown size={17} />
                </button>
                {showSchedule && <ScheduleRail rows={rows} select={open} />}
              </div>
            </>
          )}
          {page === 'calendar' && (
            <>
              <KiboCalendar rows={rows} open={open} />
              <ScheduleRail rows={rows} select={open} />
            </>
          )}
          {page === 'insights' && (
            <>
              <div className="insight-summary">
                <div>
                  <Gauge size={18} />
                  <span>Upcoming</span>
                  <strong>{summary.upcoming}</strong>
                </div>
                <div>
                  <Check size={18} />
                  <span>Past dates</span>
                  <strong>{summary.past}</strong>
                </div>
                <div>
                  <Bell size={18} />
                  <span>Due or overdue</span>
                  <strong>{summary.due.length}</strong>
                </div>
              </div>
              <StatusChart rows={rows} />
              <Marketing rows={rows} open={open} />
              {alerts}
            </>
          )}
        </main>
        {page === 'releases' && (
          <aside className="right-rail">
            {alerts}
            <StatusChart rows={rows} />
            <Marketing rows={rows} />
          </aside>
        )}
      </div>
      <div className="mobile-dock">
        <button className="primary mobile-add" onClick={() => open()}>
          <Plus size={20} /> Add release
        </button>
        <nav aria-label="Mobile navigation">
          {navs.map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => {
                setPage(id)
                window.scrollTo(0, 0)
              }}
              className={page === id ? 'active' : ''}
              aria-current={page === id ? 'page' : undefined}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>
      {message && (
        <div role="status" className="toast">
          <Check size={18} />
          {message}
          <button aria-label="Dismiss message" onClick={() => setMessage('')}>
            <X size={18} />
          </button>
        </div>
      )}
      {modal === 'filter' && (
        <Sheet title="Filter & sort" onClose={close} kind="filter-sheet">
          <Form
            className="sheet-form"
            onSubmit={(e) => {
              e.preventDefault()
              setFilters(draftFilters)
              close()
            }}
          >
            <fieldset>
              <legend>Media type</legend>
              {(['All', ...TYPES] as const).map((t) => (
                <label key={t} className="radio-row">
                  <span>
                    {t === 'Song'
                      ? 'Songs'
                      : t === 'Short film'
                        ? 'Short films'
                        : 'All'}
                  </span>
                  <input
                    type="radio"
                    name="filter-type"
                    value={t}
                    checked={draftFilters.type === t}
                    onChange={() => setDraftFilters((p) => ({ ...p, type: t }))}
                  />
                </label>
              ))}
            </fieldset>
            <label className="field">
              Status
              <select
                value={draftFilters.status}
                onChange={(e) =>
                  setDraftFilters((p) => ({
                    ...p,
                    status: e.target.value as Filters['status'],
                  }))
                }
              >
                {['All', ...STATUSES].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>Sort</legend>
              <div className="radio-grid">
                {(['Date', 'Title'] as const).map((s) => (
                  <label key={s} className="radio-row">
                    <span>{s}</span>
                    <input
                      type="radio"
                      name="sort"
                      checked={draftFilters.sort === s}
                      onChange={() =>
                        setDraftFilters((p) => ({ ...p, sort: s }))
                      }
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="sheet-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setDraftFilters(DEFAULT_FILTERS)}
              >
                Reset
              </button>
              <button type="submit" className="primary">
                Apply filters
              </button>
            </div>
          </Form>
        </Sheet>
      )}
      {modal === 'release' && (
        <Sheet
          title={selected.id ? 'Edit release' : 'Add release'}
          onClose={close}
          kind="release-sheet"
        >
          <Form className="sheet-form" onSubmit={save}>
            <div className="edit-cover">
              <Cover n={selected.cover} large />
              <div>
                <span>
                  {selected.sample ? 'Sample artwork' : 'Cover artwork'}
                </span>
                <div className="cover-options">
                  {Array.from({ length: 6 }, (_, n) => (
                    <button
                      type="button"
                      key={n}
                      aria-label={'Cover ' + (n + 1)}
                      aria-pressed={selected.cover === n}
                      className={selected.cover === n ? 'picked' : ''}
                      onClick={() => setSelected((p) => ({ ...p, cover: n }))}
                    >
                      <Cover n={n} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <label className="field">
              Release title
              <Input
                required
                maxLength={75}
                value={selected.title}
                onChange={(e) =>
                  setSelected((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="Name your release"
              />
            </label>
            <label className="field">
              Artist or director
              <Input
                maxLength={60}
                value={selected.artist}
                onChange={(e) =>
                  setSelected((p) => ({ ...p, artist: e.target.value }))
                }
                placeholder="Optional"
              />
            </label>
            <div className="form-grid">
              <label className="field">
                Media type
                <select
                  value={selected.type}
                  onChange={(e) =>
                    setSelected((p) => ({
                      ...p,
                      type: e.target.value as MediaType,
                    }))
                  }
                >
                  {TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                Status
                <select
                  value={selected.status}
                  onChange={(e) =>
                    setSelected((p) => ({
                      ...p,
                      status: e.target.value as Status,
                    }))
                  }
                >
                  {STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              Release date
              <Input
                required
                type="date"
                value={selected.date}
                onChange={(e) =>
                  setSelected((p) => ({ ...p, date: e.target.value }))
                }
              />
            </label>
            <label className="field">
              Release and marketing notes
              <Textarea
                maxLength={500}
                rows={3}
                placeholder="What needs to be done?"
                value={selected.notes}
                onChange={(e) =>
                  setSelected((p) => ({ ...p, notes: e.target.value }))
                }
              />
            </label>
            <details className="manual-details">
              <summary>Optional manual campaign metrics</summary>
              <p>
                {selected.sample
                  ? 'Example metrics are not counted in real totals.'
                  : 'Enter figures yourself; no live platform analytics.'}
              </p>
              <div className="form-grid">
                {(['views', 'clicks'] as const).map((k) => (
                  <label className="field" key={k}>
                    {k === 'views' ? 'Views' : 'Clicks'}
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={selected[k] ?? ''}
                      onChange={(e) =>
                        setSelected((p) => ({
                          ...p,
                          [k]:
                            e.target.value === ''
                              ? null
                              : Number(e.target.value),
                        }))
                      }
                    />
                  </label>
                ))}
              </div>
            </details>
            {formError && (
              <p role="alert" className="inline-error">
                {formError}
              </p>
            )}
            <div className="sheet-actions">
              {selected.id ? (
                <button
                  type="button"
                  className="danger-text"
                  onClick={() => setModal('delete')}
                >
                  <Trash2 size={17} />
                  Delete
                </button>
              ) : (
                <button type="button" className="secondary" onClick={close}>
                  Cancel
                </button>
              )}
              <button className="primary" type="submit">
                Save release
              </button>
            </div>
          </Form>
        </Sheet>
      )}
      {modal === 'delete' && (
        <Sheet
          title="Delete release?"
          onClose={() => setModal('release')}
          kind="delete-sheet"
        >
          <div className="sheet-form">
            <p>
              “{selected.title}” will be removed from this device. This cannot
              be undone.
            </p>
            <div className="sheet-actions">
              <button className="secondary" onClick={() => setModal('release')}>
                Cancel
              </button>
              <button className="danger" onClick={deleteRelease}>
                Delete release
              </button>
            </div>
          </div>
        </Sheet>
      )}
    </div>
  )
}
