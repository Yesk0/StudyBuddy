import { CalendarDays, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import {
  isPersonalSession,
  SessionCard,
  sessionCompanion,
  sessionTarget,
  sessionThreadPath,
  useSessions,
  type SessionScope,
  type StudySessionListItem,
} from '@/entities/study-session'
import { useViewer } from '@/entities/viewer'
import { AddToCalendarButton } from '@/features/export-session-ics'
import { DeleteSessionButton, SessionForm } from '@/features/plan-session'
import { SessionActions } from '@/features/respond-to-session'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config'
import { cx, isSameDay, useNow } from '@/shared/lib'
import { Alert, Button, ButtonLink, EmptyState, Panel, Skeleton } from '@/shared/ui'
import styles from './SessionList.module.css'

function withWhom(session: StudySessionListItem): string {
  if (session.group) return `group ${session.group.name}`
  if (isPersonalSession(session)) return 'personal'
  return `with ${sessionCompanion(session)}`
}

function needsAnswer(session: StudySessionListItem, viewerId: number): boolean {
  return (
    session.status === 'proposed' && session.group_id === null && session.proposer_id !== viewerId
  )
}

function statusFor(session: StudySessionListItem, viewerId: number) {
  if (needsAnswer(session, viewerId)) return { label: 'Needs your answer', tone: 'warning' as const }
  if (session.status === 'proposed') return { label: 'Waiting for answer', tone: 'neutral' as const }
  return undefined
}

/** Who may move the session: its planner, or for group sessions also the group owner. */
function canEdit(session: StudySessionListItem, viewerId: number, now: number): boolean {
  const active = session.status === 'proposed' || session.status === 'accepted'
  if (!active || new Date(session.starts_at).getTime() <= now) return false
  return session.proposer_id === viewerId || session.group?.owner_id === viewerId
}

function SessionItem({ session, viewerId }: { session: StudySessionListItem; viewerId: number }) {
  const now = useNow()
  const [editing, setEditing] = useState(false)
  const personal = isPersonalSession(session)
  const threadPath = sessionThreadPath(session)

  if (editing) {
    return (
      <SessionForm target={sessionTarget(session)} session={session} onDone={() => setEditing(false)} />
    )
  }

  return (
    <SessionCard
      session={session}
      eyebrow={withWhom(session)}
      status={statusFor(session, viewerId)}
      highlight={needsAnswer(session, viewerId)}
      actions={
        <>
          {canEdit(session, viewerId, now) && (
            <Button size="md" variant="ghost" onClick={() => setEditing(true)}>
              <Pencil size={15} aria-hidden="true" />
              Edit
            </Button>
          )}
          {personal && <DeleteSessionButton sessionId={session.id} />}
          <AddToCalendarButton session={session} withWhom={sessionCompanion(session)} />
          <SessionActions
            session={session}
            viewerId={viewerId}
            groupOwnerId={session.group?.owner_id}
          />
          {threadPath && !needsAnswer(session, viewerId) && (
            <ButtonLink to={threadPath} size="md">
              {session.group ? 'Open group' : 'Open chat'}
            </ButtonLink>
          )}
        </>
      }
    />
  )
}

/** Monday to Sunday of the week that contains `now`. */
function weekOf(now: number): Date[] {
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const monday = new Date(today)
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday)
    day.setDate(monday.getDate() + index)
    return day
  })
}

type WeekStripProps = {
  sessions: StudySessionListItem[]
  viewerId: number
  selected: Date | null
  onSelect: (day: Date | null) => void
}

/** This week at a glance: a dot marks days with sessions; a click shows only that day. */
function WeekStrip({ sessions, viewerId, selected, onSelect }: WeekStripProps) {
  const now = useNow()
  const today = new Date(now)
  return (
    <div className={styles.week} role="group" aria-label="This week">
      {weekOf(now).map((day) => {
        const onDay = sessions.filter((session) => isSameDay(new Date(session.starts_at), day))
        const waiting = onDay.some((session) => needsAnswer(session, viewerId))
        const isSelected = selected !== null && isSameDay(selected, day)
        const isToday = isSameDay(day, today)
        return (
          <button
            key={day.toISOString()}
            type="button"
            className={cx(styles.day, isToday && styles.today, isSelected && styles.daySelected)}
            aria-pressed={isSelected}
            aria-label={`${day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}: ${onDay.length} ${onDay.length === 1 ? 'session' : 'sessions'}`}
            onClick={() => onSelect(isSelected ? null : day)}
          >
            <span className={styles.dayName}>
              {day.toLocaleDateString('en-GB', { weekday: 'short' })}
            </span>
            <span className={styles.dayNumber}>{day.getDate()}</span>
            <span
              className={cx(styles.dot, onDay.length > 0 && styles.dotOn, waiting && styles.dotWaiting)}
              aria-hidden="true"
            />
          </button>
        )
      })}
    </div>
  )
}

type SessionListProps = {
  scope: SessionScope
  /** The "plan a personal session" form is open. */
  planning: boolean
  onPlan: () => void
  onPlanningDone: () => void
}

export function SessionList({ scope, planning, onPlan, onPlanningDone }: SessionListProps) {
  const { data: viewer } = useViewer()
  const viewerId = viewer?.id ?? -1
  const [day, setDay] = useState<Date | null>(null)
  const upcoming = useSessions('upcoming')
  const past = useSessions('past')
  const query = scope === 'upcoming' ? upcoming : past

  const all = query.data ?? []
  const shown = day ? all.filter((session) => isSameDay(new Date(session.starts_at), day)) : all

  return (
    <>
      <WeekStrip
        sessions={[...(upcoming.data ?? []), ...(past.data ?? [])]}
        viewerId={viewerId}
        selected={day}
        onSelect={setDay}
      />

      {planning && (
        <div className={styles.form}>
          <SessionForm target={{ kind: 'personal' }} onDone={onPlanningDone} />
        </div>
      )}

      {query.isPending && <Skeleton rows={3} height={112} />}
      {query.isError && <Alert tone="error">{errorMessage(query.error)}</Alert>}

      {query.isSuccess && all.length === 0 && !planning && scope === 'upcoming' && (
        <Panel>
          <EmptyState
            icon={CalendarDays}
            title="No upcoming sessions"
            text="Plan a personal study session for yourself, propose one in a chat with a study partner, or schedule one in a group."
            action={
              <>
                <Button size="md" onClick={onPlan}>
                  <Plus size={16} aria-hidden="true" />
                  Plan a personal session
                </Button>
                <ButtonLink to={ROUTES.chats} variant="secondary">
                  Go to chats
                </ButtonLink>
              </>
            }
          />
        </Panel>
      )}
      {query.isSuccess && all.length === 0 && scope === 'past' && (
        <EmptyState
          icon={CalendarDays}
          title="No past sessions yet"
          text="Finished, declined and cancelled sessions show up here."
        />
      )}
      {query.isSuccess && all.length > 0 && shown.length === 0 && day && (
        <EmptyState
          compact
          icon={CalendarDays}
          title={`Nothing on ${day.toLocaleDateString('en-GB', { weekday: 'long' })}`}
          text={scope === 'upcoming' ? 'This day is free.' : 'No past sessions on this day.'}
          action={
            <Button size="sm" variant="secondary" onClick={() => setDay(null)}>
              Show all days
            </Button>
          }
        />
      )}

      {shown.length > 0 && (
        <div className={styles.list}>
          {shown.map((session) => (
            <SessionItem key={session.id} session={session} viewerId={viewerId} />
          ))}
        </div>
      )}
    </>
  )
}
