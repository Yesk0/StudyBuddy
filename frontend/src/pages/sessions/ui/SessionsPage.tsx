import { Plus } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { Button, Page } from '@/shared/ui'
import { SessionList } from '@/widgets/session-list'

export function SessionsPage() {
  // `?plan=1` opens the form, so other pages can link straight to "plan a session".
  const [params, setParams] = useSearchParams()
  const planning = params.get('plan') === '1'
  const setPlanning = (open: boolean) => setParams(open ? { plan: '1' } : {}, { replace: true })

  return (
    <Page
      title="Study sessions"
      subtitle="Your personal study time and the sessions you planned with partners and groups."
      actions={
        !planning && (
          <Button size="md" onClick={() => setPlanning(true)}>
            <Plus size={16} aria-hidden="true" />
            Plan a session
          </Button>
        )
      }
    >
      <SessionList
        planning={planning}
        onPlan={() => setPlanning(true)}
        onPlanningDone={() => setPlanning(false)}
      />
    </Page>
  )
}
