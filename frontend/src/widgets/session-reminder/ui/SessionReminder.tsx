import { AlarmClock } from 'lucide-react'
import {
  formatSessionTime,
  isSessionInProgress,
  isSessionSoon,
  sessionCompanion,
  sessionThreadPath,
  useSessions,
} from '@/entities/study-session'
import { ROUTES } from '@/shared/config'
import { formatFromNow, useNow } from '@/shared/lib'
import { ButtonLink } from '@/shared/ui'
import styles from './SessionReminder.module.css'

/** In-app reminder for confirmed sessions in the next 24 hours (an email is sent as well). */
export function SessionReminder() {
  const now = useNow()
  const { data: sessions = [] } = useSessions('upcoming')
  const soon = sessions.filter((session) => isSessionSoon(session, now))
  if (soon.length === 0) return null

  const [next] = soon
  const when = isSessionInProgress(next, now)
    ? 'is happening now'
    : `starts ${formatFromNow(next.starts_at, now)}`
  const companion = sessionCompanion(next)
  const threadPath = sessionThreadPath(next)

  return (
    <aside className={styles.banner} aria-label="Upcoming session reminder" data-reminder>
      <AlarmClock className={styles.icon} size={18} aria-hidden="true" />
      <p className={styles.text}>
        <strong>{next.title}</strong>
        {companion && ` with ${companion}`} {when} · {formatSessionTime(next)}
        {soon.length > 1 && <span className={styles.more}> · +{soon.length - 1} more soon</span>}
      </p>
      <ButtonLink to={threadPath ?? ROUTES.sessions} size="sm" variant="secondary">
        {next.group ? 'Open group' : threadPath ? 'Open chat' : 'View sessions'}
      </ButtonLink>
    </aside>
  )
}
