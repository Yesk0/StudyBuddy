import { Compass, Plus } from 'lucide-react'
import { useMyProfile } from '@/entities/profile'
import { ROUTES } from '@/shared/config'
import { ButtonLink, Page } from '@/shared/ui'
import { Dashboard } from '@/widgets/dashboard'

function greeting(hour: number): string {
  if (hour < 5) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardPage() {
  const { data: profile } = useMyProfile()
  const now = new Date()
  const firstName = profile?.full_name.split(' ')[0]

  return (
    <Page
      title={firstName ? `${greeting(now.getHours())}, ${firstName}` : greeting(now.getHours())}
      subtitle={now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
      actions={
        <>
          <ButtonLink to={`${ROUTES.sessions}?plan=1`} variant="secondary">
            <Plus size={16} aria-hidden="true" />
            Plan a session
          </ButtonLink>
          <ButtonLink to={ROUTES.matches}>
            <Compass size={16} aria-hidden="true" />
            Find partners
          </ButtonLink>
        </>
      }
    >
      <Dashboard />
    </Page>
  )
}
