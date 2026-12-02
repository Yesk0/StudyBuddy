import { CalendarDays } from 'lucide-react'
import { Page } from '@/shared/ui'
import { SessionList } from '@/widgets/session-list'

export function SessionsPage() {
  return (
    <Page
      icon={CalendarDays}
      title="Study sessions"
      subtitle="Sessions you planned with your study partners."
    >
      <SessionList />
    </Page>
  )
}
