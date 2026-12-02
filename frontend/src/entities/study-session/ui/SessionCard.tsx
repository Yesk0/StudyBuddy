import { CalendarDays } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx, formatFromNow, formatTime, useNow } from '@/shared/lib'
import { Tag, type TagTone } from '@/shared/ui'
import {
  formatSessionTime,
  isSessionInProgress,
  isSessionSoon,
  sessionEndsAt,
} from '../lib/sessionTime'
import type { SessionStatus, StudySession } from '../model/types'
import styles from './SessionCard.module.css'

const STATUS: Record<SessionStatus, { label: string; tone: TagTone }> = {
  proposed: { label: 'Waiting for answer', tone: 'warning' },
  accepted: { label: 'Confirmed', tone: 'success' },
  declined: { label: 'Declined', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
}

export type SessionStatusBadge = { label: string; tone: TagTone }

type SessionCardProps = {
  session: StudySession
  /** Row: who it is with. Message: the header line, e.g. "Aigerim proposed a session". */
  eyebrow?: ReactNode
  actions?: ReactNode
  /** "row" for lists (date tile on the left), "message" for a proposal inside a chat. */
  layout?: 'row' | 'message'
  /** Overrides the status tag, e.g. "Needs your answer". */
  status?: SessionStatusBadge
  /** Draws attention to a session that waits for the student. */
  highlight?: boolean
  className?: string
}

function placeOf(session: StudySession): string {
  if (session.location) return session.location
  return session.format === 'online' ? 'Online' : 'In person'
}

export function SessionCard({
  session,
  eyebrow,
  actions,
  layout = 'row',
  status = STATUS[session.status],
  highlight = false,
  className,
}: SessionCardProps) {
  const now = useNow()
  const active = session.status === 'proposed' || session.status === 'accepted'
  const inProgress = active && isSessionInProgress(session, now)
  const upcoming = active && new Date(session.starts_at).getTime() > now
  const soon = isSessionSoon(session, now)
  const start = new Date(session.starts_at)
  const timeRange = `${formatTime(start)}–${formatTime(sessionEndsAt(session))}`
  const relative = inProgress
    ? 'Happening now'
    : upcoming && soon
      ? `Starts ${formatFromNow(session.starts_at, now)}`
      : null

  if (layout === 'message') {
    return (
      <article className={cx(styles.message, className)}>
        <header className={styles.messageHead}>
          <CalendarDays size={16} aria-hidden="true" />
          <span>{eyebrow ?? 'Study session'}</span>
        </header>
        <div className={styles.messageBody}>
          <h3 className={styles.when}>{formatSessionTime(session)}</h3>
          <p className={styles.meta}>
            {placeOf(session)} · {session.title}
          </p>
          <div className={styles.tags}>
            <Tag tone={status.tone}>{status.label}</Tag>
            {relative && <span className={styles.relative}>{relative}</span>}
          </div>
          {actions && <div className={styles.messageActions}>{actions}</div>}
        </div>
      </article>
    )
  }

  const tile =
    session.status === 'accepted' && upcoming
      ? styles.tileInk
      : highlight
        ? styles.tileLime
        : undefined

  return (
    <article className={cx(styles.row, highlight && styles.highlight, className)}>
      <div className={cx(styles.tile, tile)} aria-hidden="true">
        <span className={styles.weekday}>
          {start.toLocaleDateString('en-GB', { weekday: 'short' })}
        </span>
        <span className={styles.dayNumber}>{start.getDate()}</span>
      </div>
      <div className={styles.main}>
        <div className={styles.titleLine}>
          <h3 className={styles.title}>{session.title}</h3>
          <Tag tone={status.tone}>{status.label}</Tag>
          {relative && <span className={styles.relative}>{relative}</span>}
        </div>
        <p className={styles.meta}>
          <span className={styles.srOnly}>
            {start.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
            ,{' '}
          </span>
          {timeRange} · {placeOf(session)}
          {eyebrow && <> · {eyebrow}</>}
        </p>
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </article>
  )
}
