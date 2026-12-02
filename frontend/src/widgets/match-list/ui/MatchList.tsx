import { MessageCircle, SearchX } from 'lucide-react'
import { useState } from 'react'
import { MatchCard, useMatches, type MatchCandidate } from '@/entities/match'
import { useMyProfile } from '@/entities/profile'
import { InviteButton } from '@/features/invite-classmates'
import { RequestActions } from '@/features/respond-to-request'
import { SendRequestForm } from '@/features/send-study-request'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config'
import {
  Alert,
  Button,
  ButtonLink,
  Chip,
  ChipGroup,
  EmptyState,
  Panel,
  Skeleton,
  Tag,
} from '@/shared/ui'
import styles from './MatchList.module.css'

function MatchActions({
  match,
  composing,
  onCompose,
}: {
  match: MatchCandidate
  composing: boolean
  onCompose: () => void
}) {
  switch (match.status) {
    case 'connected':
      return (
        <ButtonLink
          to={ROUTES.chat(match.connection_id!)}
          size="lg"
          variant="secondary"
          className={styles.wide}
        >
          <MessageCircle size={16} aria-hidden="true" />
          Open chat
        </ButtonLink>
      )
    case 'outgoing':
      return (
        <>
          <p className={styles.note}>
            <Tag tone="warning">Pending</Tag> Request sent, waiting for an answer
          </p>
          <RequestActions requestId={match.request_id!} direction="outgoing" size="lg" wide />
        </>
      )
    case 'incoming':
      return (
        <>
          <p className={styles.note}>
            <Tag tone="primary">New</Tag> Wants to study with you
          </p>
          <RequestActions requestId={match.request_id!} direction="incoming" size="lg" wide />
        </>
      )
    case 'declined':
      return (
        <p className={styles.note}>
          <Tag tone="danger">Declined</Tag>
        </p>
      )
    default:
      return composing ? null : (
        <Button size="lg" className={styles.wide} onClick={onCompose}>
          Send request
        </Button>
      )
  }
}

type Filters = { course: string | null; freeOnMyDays: boolean; inPerson: boolean }

function matchesQuery(match: MatchCandidate, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return [match.full_name, match.major, ...match.shared_courses].some((text) =>
    text.toLowerCase().includes(needle),
  )
}

/** Partner cards, best match first, with course, day and format filters. */
export function MatchList({ query = '' }: { query?: string }) {
  const [filters, setFilters] = useState<Filters>({
    course: null,
    freeOnMyDays: false,
    inPerson: false,
  })
  const [composingFor, setComposingFor] = useState<number | null>(null)
  const { data: profile } = useMyProfile()
  const { data: matches, isPending, isError, error } = useMatches(filters.course)
  const { course } = filters
  const toggle = (key: 'freeOnMyDays' | 'inPerson') =>
    setFilters((current) => ({ ...current, [key]: !current[key] }))

  const visible = matches?.filter(
    (match) =>
      matchesQuery(match, query) &&
      (!filters.freeOnMyDays || match.shared_days.length > 0) &&
      (!filters.inPerson || match.study_format !== 'online'),
  )
  const narrowed = Boolean(query.trim()) || filters.freeOnMyDays || filters.inPerson

  return (
    <>
      <div className={styles.toolbar}>
        <ChipGroup aria-label="Filter partners">
          {profile && profile.courses.length > 1 && (
            <>
              <Chip
                selected={course === null}
                aria-pressed={course === null}
                onClick={() => setFilters((current) => ({ ...current, course: null }))}
              >
                All courses
              </Chip>
              {profile.courses.map((name) => (
                <Chip
                  key={name}
                  selected={course === name}
                  aria-pressed={course === name}
                  onClick={() => setFilters((current) => ({ ...current, course: name }))}
                >
                  {name}
                </Chip>
              ))}
              <span className={styles.divider} aria-hidden="true" />
            </>
          )}
          <Chip
            selected={filters.freeOnMyDays}
            aria-pressed={filters.freeOnMyDays}
            onClick={() => toggle('freeOnMyDays')}
          >
            Free on my days
          </Chip>
          <Chip
            selected={filters.inPerson}
            aria-pressed={filters.inPerson}
            onClick={() => toggle('inPerson')}
          >
            In person
          </Chip>
        </ChipGroup>
        <span className={styles.sort}>
          Sort: <strong>Best match</strong>
        </span>
      </div>

      {isPending && (
        <div className={styles.grid}>
          <Skeleton rows={1} height={245} />
          <Skeleton rows={1} height={245} />
          <Skeleton rows={1} height={245} />
        </div>
      )}
      {isError && <Alert tone="error">{errorMessage(error)}</Alert>}
      {matches && matches.length === 0 && (
        <Panel>
          <EmptyState
            icon={SearchX}
            title={course ? `Nobody else takes ${course} yet` : 'No study partners yet'}
            text="Only students who share at least one of your courses show up here, and nobody else has added them so far. Invite your classmates, or check that your course names are complete."
            action={
              <>
                <InviteButton variant="primary" />
                <ButtonLink to={ROUTES.profileEdit} variant="secondary">
                  Edit my courses
                </ButtonLink>
              </>
            }
          />
        </Panel>
      )}
      {matches && matches.length > 0 && visible?.length === 0 && (
        <EmptyState
          icon={SearchX}
          title="No one fits these filters"
          text="Try another search or turn a filter off."
        />
      )}
      {visible && visible.length > 0 && (
        <div className={styles.grid}>
          {visible.map((match, index) => (
            <MatchCard
              key={match.user_id}
              match={match}
              highlight={index === 0 && !narrowed}
              profileTo={ROUTES.student(match.user_id)}
              actions={
                <MatchActions
                  match={match}
                  composing={composingFor === match.user_id}
                  onCompose={() => setComposingFor(match.user_id)}
                />
              }
              below={
                composingFor === match.user_id &&
                match.status === 'none' && (
                  <SendRequestForm
                    receiverId={match.user_id}
                    courses={match.shared_courses}
                    onClose={() => setComposingFor(null)}
                  />
                )
              }
            />
          ))}
        </div>
      )}
    </>
  )
}
