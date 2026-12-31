import { useEffect, useId, useRef, useState } from 'react'
import { CalendarDays, ChevronUp, type LucideIcon } from 'lucide-react'
import { parseISO, startOfMonth } from 'date-fns'
import { Input } from './ui/input'
import { Field, FieldLabel } from '../vendor/coss-field'
import { Calendar } from '../vendor/coss-calendar'
import { calendarClasses } from './calendar-style'
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from '../vendor/coss-select'
import { formatDate, todayISO, validDate } from '../model'

/** coss controls share our existing design tokens and live inside the native modal. */
export function ReleaseSelect<T extends string>({
  label,
  name,
  options,
  value,
  onChange,
  icons,
}: {
  label: string
  name: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  icons?: Partial<Record<T, LucideIcon>>
}) {
  const id = useId()
  const wrapper = useRef<HTMLDivElement>(null)
  const portalContainer = useRef<HTMLElement | null>(null)
  useEffect(() => {
    portalContainer.current = wrapper.current?.closest('dialog') ?? null
  }, [])
  const Icon: LucideIcon | undefined = icons?.[value]
  return (
    <div ref={wrapper} className="release-select-field">
      <Field className="field" name={name}>
        <FieldLabel id={id + '-label'} htmlFor={id}>
          {label}
        </FieldLabel>
        <Select<T>
          name={name}
          value={value}
          modal={false}
          items={options.map((option) => ({ value: option, label: option }))}
          onValueChange={(next) => {
            if (next != null) onChange(next)
          }}
        >
          <SelectTrigger
            id={id}
            className="release-select-trigger"
            aria-labelledby={id + '-label'}
          >
            {Icon && <Icon size={17} aria-hidden="true" />}
            <SelectValue />
          </SelectTrigger>
          <SelectPopup
            alignItemWithTrigger={false}
            portalProps={{ container: portalContainer }}
            className="release-select-list"
          >
            {options.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectPopup>
        </Select>
      </Field>
    </div>
  )
}

export function ReleaseDateField({
  value,
  onChange,
  invalid,
}: {
  value: string
  onChange: (value: string) => void
  invalid: boolean
}) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const pickerPanel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(() =>
    startOfMonth(validDate(value) ? parseISO(value) : new Date()),
  )
  const picked = validDate(value) ? parseISO(value) : undefined
  useEffect(() => {
    if (!open) return
    const id = requestAnimationFrame(() =>
      // Align the month header below the editor's sticky header, even when
      // the complete calendar is taller than the available scroll viewport.
      pickerPanel.current?.scrollIntoView({ block: 'start', inline: 'nearest' }),
    )
    return () => cancelAnimationFrame(id)
  }, [open])
  function close() {
    setOpen(false)
    trigger.current?.focus()
  }
  function select(date: Date) {
    onChange(todayISO(date))
    close()
  }
  return (
    <div
      className="field release-date-field"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          event.stopPropagation()
          close()
        }
      }}
    >
      <label htmlFor="release-date" className="release-field-label">
        Release date <span aria-hidden="true">*</span>
      </label>
      <div className="date-input-group">
        <Input
          id="release-date"
          name="date"
          type="text"
          maxLength={10}
          required
          placeholder="YYYY-MM-DD"
          autoComplete="off"
          value={value}
          aria-describedby={id + '-hint'}
          aria-invalid={invalid || undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          ref={trigger}
          className="date-trigger"
          type="button"
          aria-label={open ? 'Close date picker' : 'Open date picker'}
          aria-expanded={open}
          aria-controls={open ? id + '-calendar' : undefined}
          onClick={() => {
            if (open) close()
            else {
              setMonth(startOfMonth(picked ?? new Date()))
              setOpen(true)
            }
          }}
        >
          {open ? (
            <ChevronUp size={19} aria-hidden="true" />
          ) : (
            <CalendarDays size={19} aria-hidden="true" />
          )}
        </button>
      </div>
      <p id={id + '-hint'} className={invalid ? 'field-error' : 'field-hint'}>
        {invalid
          ? 'Enter a real date in YYYY-MM-DD format.'
          : picked
            ? formatDate(value)
            : 'YYYY-MM-DD, or choose a date.'}
      </p>
      {open && (
        <div
          ref={pickerPanel}
          id={id + '-calendar'}
          role="group"
          aria-label="Choose release date"
          className="date-picker-panel"
        >
          <Calendar
            mode="single"
            selected={picked}
            month={month}
            onMonthChange={setMonth}
            onSelect={(date) => {
              if (date) select(date)
            }}
            autoFocus
            fixedWeeks
            showOutsideDays
            className="rd-calendar rd-calendar-picker"
            classNames={calendarClasses}
            labels={{
              labelPrevious: () => 'Previous month',
              labelNext: () => 'Next month',
            }}
          />
          <div className="date-picker-actions">
            <button
              type="button"
              className="calendar-today"
              onClick={() => select(new Date())}
            >
              Use today
            </button>
            <button type="button" className="date-dismiss" onClick={close}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
