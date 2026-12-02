import { CalendarDays, MessageCircle, Pencil, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import {
  isPersonalSession,
  SessionCard,
  sessionCompanion,
  sessionTarget,
  sessionThreadPath,
  useSessions,
  type StudySessionListItem,
} from '@/entities/study-session'
import { useViewer } from '@/entities/viewer'
import { AddToCalendarButton } from '@/features/export-session-ics'
import { DeleteSessionButton, SessionForm } from '@/features/plan-session'
import { SessionActions } from '@/features/respond-to-session'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config'
import { useNow } from '@/shared/lib'
import {
  Alert,
  Button,
  ButtonLink,
  EmptyState,
  Panel,
  SectionLabel,
  Skeleton,
} from '@/shared/ui'
import styles from './SessionList.module.css'

function eyebrow(session: StudySessionListItem): string {
  if (session.group) return `Group · ${session.group.name}`
  if (isPersonalSession(session)) return 'Personal'
  return `With ${sessionCompanion(session)}`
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
      eyebrow={eyebrow(session)}
      actions={
        <>
          <SessionActions
            session={session}
            viewerId={viewerId}
            groupOwnerId={session.group?.owner_id}
          />
          {canEdit(session, viewerId, now) && (
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
              <Pencil size={14} aria-hidden="true" />
              Edit
            </Button>
          )}
          <AddToCalendarButton session={session} withWhom={sessionCompanion(session)} />
          {personal && <DeleteSessionButton sessionId={session.id} />}
          {threadPath && (
            <ButtonLink to={threadPath} size="sm" variant="ghost">
              {session.group ? <Users size={14} aria-hidden="true" /> : <MessageCircle size={14} aria-hidden="true" />}
              {session.group ? 'Open group' : 'Open chat'}
            </ButtonLink>
          )}
        </>
      }
    />
  )
}

function SessionGroup({
  title,
  sessions,
  viewerId,
}: {
  title: string
  sessions: StudySessionListItem[]
  viewerId: number
}) {
  if (sessions.length === 0) return null
  return (
    <section className={styles.group}>
      <SectionLabel>
        {title} · {sessions.length}
      </SectionLabel>
      <div className={styles.list}>
        {sessions.map((session) => (
          <SessionItem key={session.id} session={session} viewerId={viewerId} />
        ))}
      </div>
    </section>
  )
}

function PastSessions({ viewerId }: { viewerId: number }) {
  const past = useSessions('past')
  if (past.isPending) return <Skeleton rows={2} height={120} />
  if (past.isError) return <Alert tone="error">{errorMessage(past.error)}</Alert>
  if (past.data.length === 0) {
    return (
      <section className={styles.group}>
        <SectionLabel>Past and cancelled</SectionLabel>
        <p className={styles.muted}>No past sessions yet.</p>
      </section>
    )
  }
  return <SessionGroup title="Past and cancelled" sessions={past.data} viewerId={viewerId} />
}

type SessionListProps = {
  /** The "plan a personal session" form is open. */
  planning: boolean
  onPlan: () => void
  onPlanningDone: () => void
}

export function SessionList({ planning, onPlan, onPlanningDone }: SessionListProps) {
  const { data: viewer } = useViewer()
  const viewerId = viewer?.id ?? -1
  const [showPast, setShowPast] = useState(false)
  const upcoming = useSessions('upcoming')

  const sessions = upcoming.data ?? []
  const needsAnswer = sessions.filter((s) => s.status === 'proposed' && s.proposer_id !== viewerId)
  const waiting = sessions.filter((s) => s.status === 'proposed' && s.proposer_id === viewerId)
  const confirmed = sessions.filter((s) => s.status === 'accepted')

  return (
    <>
      {planning && (
        <div className={styles.form}>
          <SessionForm target={{ kind: 'personal' }} onDone={onPlanningDone} />
        </div>
      )}

      {upcoming.isPending && <Skeleton rows={3} height={120} />}
      {upcoming.isError && <Alert tone="error">{errorMessage(upcoming.error)}</Alert>}
      {upcoming.isSuccess && sessions.length === 0 && !planning && (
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

      <SessionGroup title="Needs your answer" sessions={needsAnswer} viewerId={viewerId} />
      <SessionGroup title="Upcoming" sessions={confirmed} viewerId={viewerId} />
      <SessionGroup title="Waiting for your partner" sessions={waiting} viewerId={viewerId} />

      {showPast ? (
        <PastSessions viewerId={viewerId} />
      ) : (
        <Button
          className={styles.pastToggle}
          variant="ghost"
          size="sm"
          onClick={() => setShowPast(true)}
        >
          Show past and cancelled sessions
        </Button>
      )}
    </>
  )
}
