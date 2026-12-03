import { Link2 } from 'lucide-react'
import { toast } from 'sonner'
import type { GroupDetail } from '@/entities/group'
import { useMatches } from '@/entities/match'
import { yearLabel } from '@/entities/profile'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config'
import { Alert, Avatar, Button, EmptyState, Panel, SectionLabel, Skeleton } from '@/shared/ui'
import { useInviteStudent, useRespondToInvite } from '../model/useGroupInvites'
import styles from './InvitePanel.module.css'

function groupLink(groupId: number): string {
  return `${window.location.origin}${ROUTES.group(groupId)}`
}

/** For students who are not in the list: they open the link and ask to join. */
function CopyLinkButton({ groupId }: { groupId: number }) {
  const copy = async () => {
    const link = groupLink(groupId)
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Group link copied', { description: 'Anyone with it can ask to join.' })
    } catch {
      toast('Share this link', { description: link, duration: 10000 })
    }
  }
  return (
    <Button size="md" variant="secondary" onClick={copy}>
      <Link2 size={16} aria-hidden="true" />
      Copy group link
    </Button>
  )
}

function WaitingInvite({ inviteId, name }: { inviteId: number; name: string }) {
  const withdraw = useRespondToInvite(inviteId)
  return (
    <li className={styles.row}>
      <Avatar name={name} size={36} />
      <span className={styles.who}>
        <span className={styles.name}>{name}</span>
        <span className={styles.meta}>Invited, waiting for an answer</span>
      </span>
      <Button
        size="sm"
        variant="ghost"
        disabled={withdraw.isPending}
        onClick={() => withdraw.mutate('cancel')}
      >
        Cancel
      </Button>
    </li>
  )
}

/** Students who take the group's course and could join, with the invitations already sent. */
export function InvitePanel({ group }: { group: GroupDetail }) {
  const invite = useInviteStudent(group.id)
  const { data: matches, isPending, isError, error } = useMatches(group.course)

  const memberIds = new Set(group.members.map((member) => member.user_id))
  const invitedIds = new Set(group.pending_invites.map((item) => item.user.user_id))
  const askedIds = new Set(group.pending_requests.map((request) => request.user.user_id))
  const suggestions = (matches ?? []).filter(
    (match) =>
      !memberIds.has(match.user_id) && !invitedIds.has(match.user_id) && !askedIds.has(match.user_id),
  )
  const full = group.member_count >= group.max_members

  return (
    <Panel>
      <SectionLabel>Invite to the group</SectionLabel>
      {group.pending_invites.length > 0 && (
        <ul className={styles.list}>
          {group.pending_invites.map((item) => (
            <WaitingInvite key={item.id} inviteId={item.id} name={item.user.full_name} />
          ))}
        </ul>
      )}

      {full ? (
        <p className={styles.note}>The group is full. Remove a member to make room.</p>
      ) : (
        <>
          {isPending && <Skeleton rows={2} height={48} />}
          {isError && <Alert tone="error">{errorMessage(error)}</Alert>}
          {matches && suggestions.length === 0 && (
            <EmptyState
              compact
              title="No one to suggest yet"
              text={`Nobody else who takes ${group.course} is free to invite. Share the group link with classmates: they can ask to join.`}
            />
          )}
          {suggestions.length > 0 && (
            <ul className={styles.list}>
              {suggestions.slice(0, 6).map((match) => (
                <li key={match.user_id} className={styles.row}>
                  <Avatar name={match.full_name} size={36} />
                  <span className={styles.who}>
                    <span className={styles.name}>{match.full_name}</span>
                    <span className={styles.meta}>
                      {yearLabel(match.year_of_study)} · {match.major} · {match.score}% match
                    </span>
                  </span>
                  <Button
                    size="sm"
                    disabled={invite.isPending}
                    onClick={() => invite.mutate(match.user_id)}
                  >
                    Invite
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {invite.isError && (
            <p role="alert" className={styles.error}>
              {errorMessage(invite.error)}
            </p>
          )}
        </>
      )}
      <div className={styles.footer}>
        <CopyLinkButton groupId={group.id} />
      </div>
    </Panel>
  )
}
