import { downloadIcs, type StudySession } from '@/entities/study-session'
import { CalendarPlus } from 'lucide-react'
import { Button } from '@/shared/ui'

type AddToCalendarButtonProps = {
  session: StudySession
  /** Partner name or group name for the event description; null for a personal session. */
  withWhom: string | null
}

/** Downloads the session as an .ics file that any calendar app can import. */
export function AddToCalendarButton({ session, withWhom }: AddToCalendarButtonProps) {
  if (session.status !== 'accepted') return null
  return (
    <Button size="md" variant="secondary" onClick={() => downloadIcs(session, withWhom)}>
      <CalendarPlus size={15} aria-hidden="true" />
      Add to calendar
    </Button>
  )
}
