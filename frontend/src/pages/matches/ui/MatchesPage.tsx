import { Compass } from 'lucide-react'
import { Page } from '@/shared/ui'
import { MatchList } from '@/widgets/match-list'

export function MatchesPage() {
  return (
    <Page
      icon={Compass}
      title="Find study partners"
      subtitle="Students who take your courses, ranked by shared courses, common days and study format."
    >
      <MatchList />
    </Page>
  )
}
