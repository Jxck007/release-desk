import { Input } from './components/ui/input'
import { Textarea } from './components/ui/textarea'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Activity,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  AudioLines,
  Film,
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
import { PieChart } from './charts/pie-chart'
import { PieSlice } from './charts/pie-slice'
import { useReducedMotion } from 'motion/react'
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
  showSample = true,
}: {
  release: Release
  showSample?: boolean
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
          {showSample && r.sample ? ' · Sample' : ''}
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
  showSample,
  label,
  rows,
  open,
}: {
  label: string
  showSample: boolean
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
            <ReleaseRow
              key={r.id}
              release={r}
              showSample={showSample}
              open={() => open(r)}
            />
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
type ChartType = 'ring' | 'bars'
const chartKey = 'release-desk.chart'
function initialChart(): ChartType {
  try {
    return localStorage.getItem(chartKey) === 'bars' ? 'bars' : 'ring'
  } catch {
    return 'ring'
  }
}

function StatusChart({
  rows,
  view,
  choose,
}: {
  rows: Release[]
  view: ChartType
  choose: (v: ChartType) => void
}) {
  const data = useMemo(
    () =>
      summarize(rows).status.map(({ name, count }, i) => ({
        label: name,
        value: count,
        color: statusColors[i],
      })),
    [rows],
  )
  const slices = useMemo(() => data.filter((d) => d.value > 0), [data])
  const reduce = useReducedMotion()
  const total = rows.length
  const [point, setPoint] = useState<number | null>(null)
  const activeSlice = point === null ? undefined : slices[point]
  return (
    <section className="status-card">
      <div className="section-heading">
        <h2>Release status</h2>
        {total > 0 && (
          <label className="chart-picker">
            <span className="sr-only">Chart type</span>
            <select
              value={view}
              onChange={(e) => {
                setPoint(null)
                choose(e.target.value === 'bars' ? 'bars' : 'ring')
              }}
            >
              <option value="ring">Ring</option>
              <option value="bars">Bars</option>
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </label>
        )}
      </div>
      {!total ? (
        <p className="quiet-empty">Add a release to see its status here.</p>
      ) : (
        <div className={'distribution chart-' + view}>
          <div
            key={view}
            className="status-graph"
            role="group"
            aria-label="Release counts by status"
          >
            {view === 'ring' ? (
              <>
                <PieChart
                  data={slices}
                  hoveredIndex={point}
                  onHoverChange={setPoint}
                  size={164}
                  innerRadius={61}
                  hoverOffset={5}
                  padAngle={slices.length > 1 ? Math.min(0.045, 1 / total) : 0}
                  cornerRadius={3}
                  enterTransition={{ duration: reduce ? 0 : 0.32 }}
                  enterStaggerScale={0}
                >
                  {slices.map((d, i) => (
                    <PieSlice
                      key={d.label}
                      index={i}
                      animate={!reduce}
                      hoverEffect={reduce ? 'none' : 'grow'}
                    />
                  ))}
                </PieChart>
                <div className="ring-total">
                  <strong>{activeSlice?.value ?? total}</strong>
                  {activeSlice?.label ?? (total === 1 ? 'release' : 'releases')}
                </div>
              </>
            ) : (
              <BarChart
                className="h-full"
                aspectRatio="auto"
                orientation="horizontal"
                data={data}
                xDataKey="label"
                barGap={0}
                barWidth={10}
                animationDuration={reduce ? 0 : 300}
                yDomainTween={!reduce}
                // Center a 10px mark in each 40px legend row without changing the scale.
                margin={{ top: 15, bottom: -15, left: 0, right: 0 }}
              >
                <Bar
                  dataKey="value"
                  colorKey="color"
                  fill="var(--accent)"
                  lineCap={5}
                />
              </BarChart>
            )}
          </div>
          <ul className="legend">
            {data.map((d) => (
              <li key={d.label}>
                {view === 'ring' && (
                  <span className="key-dot" style={{ background: d.color }} />
                )}
                <span>{d.label}</span>
                <strong>{d.value}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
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
  if (!campaigns.length)
    return open ? (
      <p className="metric-hint">
        Edit a release to record campaign views and clicks. Samples are
        excluded.
      </p>
    ) : null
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
      {rows.some((r) => r.sample) && <p>Excludes sample releases.</p>}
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
  const [view, setView] = useState(initialChart)
  function choose(next: ChartType) {
    setView(next)
    try {
      localStorage.setItem(chartKey, next)
    } catch {
      /* Keep this session's preference. */
    }
  }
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
  const allSamples = rows.every((r) => r.sample)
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
  const featuredDue = summary.due.some((r) => r.id === next?.id)
  const otherAlerts =
    page === 'releases'
      ? summary.due.filter((r) => r.id !== next?.id)
      : summary.due
  const alerts = otherAlerts.length > 0 && (
    <section className="alert-panel">
      <h2>
        <Bell size={19} />
        Schedule alerts
      </h2>
      {otherAlerts.map((r) => (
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
              <span>
                {allSamples ? 'Sample library' : 'Includes sample releases'}
              </span>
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
                <div
                  className={
                    featuredDue ? 'spotlight alert-panel' : 'spotlight'
                  }
                >
                  <button
                    className={'featured art-' + next.cover}
                    onClick={() => open(next)}
                  >
                    <div className="featured-info">
                      <p>
                        Next {next.type === 'Song' ? 'song' : 'short film'} ·{' '}
                        {next.status}
                      </p>
                      <h2>{next.title}</h2>
                      {next.artist && <small>{next.artist}</small>}
                      <div className="release-when">
                        {featuredDue ? (
                          <Bell size={16} />
                        ) : (
                          <CalendarDays size={16} />
                        )}
                        {formatDate(next.date)}
                        {featuredDue && <span>{dueLabel(next)}</span>}
                      </div>
                    </div>
                    <div
                      aria-hidden="true"
                      className={
                        next.type === 'Song' ? 'sleeve record' : 'sleeve reel'
                      }
                    >
                      <div className="medium" />
                      <Cover n={next.cover} />
                    </div>
                  </button>
                </div>
              )}
              {otherAlerts.length > 0 && (
                <button
                  className="due-banner"
                  onClick={() =>
                    otherAlerts.length === 1
                      ? open(otherAlerts[0])
                      : setPage('insights')
                  }
                >
                  <Bell size={18} />
                  {otherAlerts.length === 1 && (
                    <strong>{otherAlerts[0].title}</strong>
                  )}
                  {otherAlerts.length === 1
                    ? dueLabel(otherAlerts[0])
                    : otherAlerts.length + ' more schedule alerts'}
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
                    showSample={!allSamples}
                    label="Upcoming"
                    rows={visible.upcoming}
                    open={open}
                  />
                  <Section
                    showSample={!allSamples}
                    label="Past"
                    rows={visible.past}
                    open={open}
                  />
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
                {showChart && (
                  <StatusChart rows={rows} view={view} choose={choose} />
                )}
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
                  <span>Upcoming</span>
                  <strong>{summary.upcoming}</strong>
                </div>
                <div>
                  <span>Past</span>
                  <strong>{summary.past}</strong>
                </div>
                <div>
                  <span>Alerts</span>
                  <strong>{summary.due.length}</strong>
                </div>
              </div>
              <StatusChart rows={rows} view={view} choose={choose} />
              <Marketing rows={rows} open={open} />
              {alerts}
            </>
          )}
        </main>
        {page === 'releases' && (
          <aside className="right-rail">
            <StatusChart rows={rows} view={view} choose={choose} />
            {alerts}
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
