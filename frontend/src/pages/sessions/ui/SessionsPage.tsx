import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useSessions, type SessionScope } from '@/entities/study-session'
import { Button, Page, Segmented } from '@/shared/ui'
import { SessionList } from '@/widgets/session-list'

export function SessionsPage() {
  // `?plan=1` opens the form, so other pages can link straight to "plan a session".
  const [params, setParams] = useSearchParams()
  const planning = params.get('plan') === '1'
  const setPlanning = (open: boolean) => setParams(open ? { plan: '1' } : {}, { replace: true })
  const [scope, setScope] = useState<SessionScope>('upcoming')
  const { data: upcoming } = useSessions('upcoming')

  return (
    <Page
      title="Sessions"
      subtitle="We email you a reminder 24 hours before each session."
      actions={
        <>
          <Segmented
            label="Which sessions"
            value={scope}
            onChange={setScope}
            options={[
              { value: 'upcoming', label: upcoming ? `Upcoming · ${upcoming.length}` : 'Upcoming' },
              { value: 'past', label: 'Past' },
            ]}
          />
          {!planning && (
            <Button size="lg" onClick={() => setPlanning(true)}>
              <Plus size={16} aria-hidden="true" />
              Plan a session
            </Button>
          )}
        </>
      }
    >
      <SessionList
        scope={scope}
        planning={planning}
        onPlan={() => setPlanning(true)}
        onPlanningDone={() => setPlanning(false)}
      />
    </Page>
  )
}
