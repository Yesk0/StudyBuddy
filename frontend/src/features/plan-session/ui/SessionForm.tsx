import { useState, type FormEvent } from 'react'
import type { SessionFormat, SessionTarget, StudySession } from '@/entities/study-session'
import { errorMessage } from '@/shared/api'
import { TIME, toDateTimeLocalValue } from '@/shared/lib'
import { Button, Chip, ChipGroup, SelectField, TextField } from '@/shared/ui'
import { useSaveSession } from '../model/useSaveSession'
import styles from './SessionForm.module.css'

const DURATION_OPTIONS = [
  { value: '30', label: '30 minutes' },
  { value: '60', label: '1 hour' },
  { value: '90', label: '1.5 hours' },
  { value: '120', label: '2 hours' },
  { value: '180', label: '3 hours' },
]

const FORMAT_OPTIONS: { value: SessionFormat; label: string }[] = [
  { value: 'in_person', label: 'In person' },
  { value: 'online', label: 'Online' },
]

const COPY = {
  connection: { heading: 'Propose a study session', submit: 'Send proposal' },
  group: { heading: 'Schedule a group session', submit: 'Schedule' },
  personal: { heading: 'Plan a personal session', submit: 'Save session' },
} as const

function tomorrowAtSix(): string {
  const date = new Date(Date.now() + TIME.DAY)
  date.setHours(18, 0, 0, 0)
  return toDateTimeLocalValue(date)
}

function durationOptions(current: number) {
  // Keep an unusual length chosen earlier selectable when editing.
  if (DURATION_OPTIONS.some((option) => option.value === String(current))) return DURATION_OPTIONS
  return [...DURATION_OPTIONS, { value: String(current), label: `${current} minutes` }]
}

type Errors = { title?: string; startsAt?: string }

type SessionFormProps = {
  /** The pair chat, group or personal plan the session belongs to. */
  target: SessionTarget
  /** The session being edited; a new one is created without it. */
  session?: StudySession
  defaultTitle?: string
  onDone: () => void
}

export function SessionForm({ target, session, defaultTitle = '', onDone }: SessionFormProps) {
  const [title, setTitle] = useState(session?.title ?? defaultTitle)
  const [startsAt, setStartsAt] = useState(() =>
    session ? toDateTimeLocalValue(new Date(session.starts_at)) : tomorrowAtSix(),
  )
  const [duration, setDuration] = useState(String(session?.duration_minutes ?? 90))
  const [format, setFormat] = useState<SessionFormat>(session?.format ?? 'in_person')
  const [location, setLocation] = useState(session?.location ?? '')
  const [errors, setErrors] = useState<Errors>({})

  const save = useSaveSession(target, session?.id)
  const copy = COPY[target.kind]
  const editing = session !== undefined

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const next: Errors = {}
    if (!title.trim()) next.title = 'Add a short title'
    if (!startsAt || new Date(startsAt).getTime() <= Date.now()) {
      next.startsAt = 'Pick a time in the future'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return
    save.mutate(
      {
        title: title.trim(),
        starts_at: new Date(startsAt).toISOString(),
        duration_minutes: Number(duration),
        format,
        location: location.trim(),
      },
      { onSuccess: onDone },
    )
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <h3 className={styles.heading}>{editing ? 'Edit session' : copy.heading}</h3>
      {editing && target.kind === 'connection' && session.status === 'accepted' && (
        <p className={styles.note}>Your partner will be asked to confirm the new plan.</p>
      )}
      <TextField
        title="What will you study?"
        placeholder="e.g. Databases midterm prep"
        maxLength={120}
        value={title}
        error={errors.title}
        onChange={(value) => {
          setTitle(value)
          setErrors((current) => ({ ...current, title: undefined }))
        }}
      />
      <div className={styles.row}>
        <TextField
          title="Date and time"
          type="datetime-local"
          min={toDateTimeLocalValue(new Date())}
          value={startsAt}
          error={errors.startsAt}
          onChange={(value) => {
            setStartsAt(value)
            setErrors((current) => ({ ...current, startsAt: undefined }))
          }}
        />
        <SelectField
          title="Duration"
          placeholder="Duration"
          options={durationOptions(Number(duration))}
          value={duration}
          onChange={setDuration}
        />
      </div>
      <div>
        <p className={styles.label}>Format</p>
        <ChipGroup>
          {FORMAT_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              selected={format === option.value}
              aria-pressed={format === option.value}
              onClick={() => setFormat(option.value)}
            >
              {option.label}
            </Chip>
          ))}
        </ChipGroup>
      </div>
      <TextField
        title={format === 'online' ? 'Meeting link (optional)' : 'Place (optional)'}
        placeholder={format === 'online' ? 'https://meet.google.com/…' : 'e.g. Library, room 204'}
        maxLength={200}
        value={location}
        onChange={setLocation}
      />
      {save.isError && (
        <p className={styles.error} role="alert">
          {errorMessage(save.error)}
        </p>
      )}
      <div className={styles.actions}>
        <Button variant="ghost" size="md" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" size="md" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : editing ? 'Save changes' : copy.submit}
        </Button>
      </div>
    </form>
  )
}
