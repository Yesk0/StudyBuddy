import type { SessionTarget } from '../api/sessionApi'
import type { StudySession } from '../model/types'

/** A session planned for oneself, without a partner or a group. */
export function isPersonalSession(session: StudySession): boolean {
  return session.connection_id === null && session.group_id === null
}

/** The pair chat, group or personal plan a session belongs to. */
export function sessionTarget(session: StudySession): SessionTarget {
  if (session.group_id !== null) return { kind: 'group', id: session.group_id }
  if (session.connection_id !== null) return { kind: 'connection', id: session.connection_id }
  return { kind: 'personal' }
}
