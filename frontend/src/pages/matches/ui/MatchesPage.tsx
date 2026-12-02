import { useState } from 'react'
import { useMatches } from '@/entities/match'
import { Page, SearchField } from '@/shared/ui'
import { MatchList } from '@/widgets/match-list'

function subtitle(count: number | undefined): string {
  if (count === undefined) return 'Students who take your courses. Best matches first.'
  if (count === 0) return 'Nobody shares your courses yet.'
  return `${count} ${count === 1 ? 'student shares' : 'students share'} your courses. Best matches first.`
}

export function MatchesPage() {
  const [query, setQuery] = useState('')
  const { data: matches } = useMatches(null)
  return (
    <Page
      title="Find partners"
      subtitle={subtitle(matches?.length)}
      actions={
        <SearchField
          label="Search partners"
          placeholder="Search by name or course"
          value={query}
          onChange={setQuery}
        />
      }
    >
      <MatchList query={query} />
    </Page>
  )
}
