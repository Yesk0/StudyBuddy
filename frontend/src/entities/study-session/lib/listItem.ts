import { ROUTES } from '@/shared/config'
import type { StudySessionListItem } from '../model/types'

/** "Bob Marley" for pair sessions, "group “DB squad”" for group ones, null for personal ones. */
export function sessionCompanion(session: StudySessionListItem): string | null {
  if (session.group) return `group “${session.group.name}”`
  if (session.connection_id !== null) return session.partner?.full_name ?? 'your study partner'
  return null
}

/** Where the session is discussed: the pair chat or the group page; personal ones have none. */
export function sessionThreadPath(session: StudySessionListItem): string | null {
  if (session.group) return ROUTES.group(session.group.id)
  if (session.connection_id !== null) return ROUTES.chat(session.connection_id)
  return null
}
