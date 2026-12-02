import { MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useMatches } from '@/entities/match'
import { ProfileDetails, useStudentProfile } from '@/entities/profile'
import { SendRequestForm } from '@/features/send-study-request'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config'
import {
  BackButton,
  Button,
  ButtonLink,
  EmptyState,
  Page,
  Panel,
  Skeleton,
  Tag,
} from '@/shared/ui'
import styles from './StudentPage.module.css'

/** What the viewer can do with this student, from the same data as the partners list. */
function StudentActions({ userId }: { userId: number }) {
  const { data: matches } = useMatches(null)
  const [composing, setComposing] = useState(false)
  const match = matches?.find((candidate) => candidate.user_id === userId)
  if (!match) return null

  switch (match.status) {
    case 'connected':
      return (
        <ButtonLink to={ROUTES.chat(match.connection_id!)} size="lg">
          <MessageCircle size={16} aria-hidden="true" />
          Open chat
        </ButtonLink>
      )
    case 'outgoing':
      return <Tag tone="warning">Request sent</Tag>
    case 'incoming':
      return (
        <ButtonLink to={ROUTES.requests} size="lg">
          Answer their request
        </ButtonLink>
      )
    case 'declined':
      return <Tag tone="danger">Declined</Tag>
    default:
      return composing ? (
        <div className={styles.form}>
          <SendRequestForm
            receiverId={match.user_id}
            courses={match.shared_courses}
            onClose={() => setComposing(false)}
          />
        </div>
      ) : (
        <Button size="lg" onClick={() => setComposing(true)}>
          Send request
        </Button>
      )
  }
}

export function StudentPage() {
  const navigate = useNavigate()
  const userId = Number(useParams().userId)
  const { data: profile, isPending, isError, error } = useStudentProfile(userId)

  return (
    <Page title={profile?.full_name ?? 'Student'} subtitle="Study profile">
      <div className={styles.back}>
        <BackButton label="Find partners" onClick={() => navigate(ROUTES.matches)} />
      </div>
      {isPending && <Skeleton rows={1} height={320} />}
      {isError && (
        <Panel>
          <EmptyState
            title="Student not found"
            text={errorMessage(error)}
            action={<ButtonLink to={ROUTES.matches}>Find partners</ButtonLink>}
          />
        </Panel>
      )}
      {profile && (
        <Panel>
          <ProfileDetails profile={profile} />
          <div className={styles.actions}>
            <StudentActions userId={userId} />
          </div>
        </Panel>
      )}
    </Page>
  )
}
