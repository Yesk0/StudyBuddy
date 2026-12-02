import { MessageCircle, SearchX, Send } from 'lucide-react'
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
        <ButtonLink to={ROUTES.chat(match.connection_id!)} size="sm" variant="secondary">
          <MessageCircle size={14} aria-hidden="true" />
          Open chat
        </ButtonLink>
      )
    case 'outgoing':
      return (
        <>
          <Tag tone="warning">Request sent</Tag>
          <RequestActions requestId={match.request_id!} direction="outgoing" />
        </>
      )
    case 'incoming':
      return (
        <>
          <Tag tone="primary">Wants to study with you</Tag>
          <RequestActions requestId={match.request_id!} direction="incoming" />
        </>
      )
    case 'declined':
      return <Tag tone="muted">Declined</Tag>
    default:
      return composing ? null : (
        <Button size="sm" onClick={onCompose}>
          <Send size={14} aria-hidden="true" />
          Send request
        </Button>
      )
  }
}

export function MatchList() {
  const [course, setCourse] = useState<string | null>(null)
  const [composingFor, setComposingFor] = useState<number | null>(null)
  const { data: profile } = useMyProfile()
  const { data: matches, isPending, isError, error } = useMatches(course)

  return (
    <>
      {profile && profile.courses.length > 1 && (
        <ChipGroup className={styles.filters} aria-label="Filter by course">
          <Chip
            selected={course === null}
            aria-pressed={course === null}
            onClick={() => setCourse(null)}
          >
            All my courses
          </Chip>
          {profile.courses.map((name) => (
            <Chip
              key={name}
              selected={course === name}
              aria-pressed={course === name}
              onClick={() => setCourse(name)}
            >
              {name}
            </Chip>
          ))}
        </ChipGroup>
      )}

      {isPending && <Skeleton rows={4} height={76} />}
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
      {matches && matches.length > 0 && (
        <>
          <p className={styles.count}>
            {matches.length} {matches.length === 1 ? 'student shares' : 'students share'} your
            courses
          </p>
          <Panel padded={false} className={styles.list}>
            {matches.map((match) => (
              <MatchCard
                key={match.user_id}
                match={match}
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
          </Panel>
        </>
      )}
    </>
  )
}
