import { Users } from 'lucide-react'
import { useNavigate } from 'react-router'
import { useGroupInvites, type GroupInvite } from '@/entities/group'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config'
import { Avatar, Button } from '@/shared/ui'
import { useRespondToInvite } from '../model/useGroupInvites'
import styles from './ReceivedInvites.module.css'

function InviteCard({ invite }: { invite: GroupInvite }) {
  const navigate = useNavigate()
  const respond = useRespondToInvite(invite.id, (action) => {
    if (action === 'accept') navigate(ROUTES.group(invite.group_id))
  })
  const full = invite.member_count >= invite.max_members

  return (
    <li className={styles.card}>
      <Avatar name={invite.invited_by.full_name} size={44} />
      <div className={styles.text}>
        <p className={styles.title}>
          {invite.invited_by.full_name} invited you to <strong>{invite.group_name}</strong>
        </p>
        <p className={styles.meta}>
          <Users size={14} aria-hidden="true" /> {invite.course} · {invite.member_count} of{' '}
          {invite.max_members} members
        </p>
        {respond.isError && (
          <p role="alert" className={styles.error}>
            {errorMessage(respond.error)}
          </p>
        )}
      </div>
      <div className={styles.actions}>
        <Button
          size="md"
          variant="danger"
          disabled={respond.isPending}
          onClick={() => respond.mutate('decline')}
        >
          Decline
        </Button>
        <Button
          size="md"
          disabled={respond.isPending || full}
          onClick={() => respond.mutate('accept')}
        >
          {full ? 'Group is full' : 'Accept'}
        </Button>
      </div>
    </li>
  )
}

/** Invitations from group owners, shown first on the groups page; nothing when there are none. */
export function ReceivedInvites() {
  const { data: invites } = useGroupInvites()
  if (!invites || invites.length === 0) return null
  return (
    <section className={styles.section} aria-label="Group invitations">
      <h2 className={styles.heading}>
        Invitations <span className={styles.count}>{invites.length}</span>
      </h2>
      <ul className={styles.list}>
        {invites.map((invite) => (
          <InviteCard key={invite.id} invite={invite} />
        ))}
      </ul>
    </section>
  )
}
