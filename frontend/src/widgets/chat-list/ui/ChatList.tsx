import { MessageCircle, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { useConnections, type Connection } from '@/entities/connection'
import { useGroups } from '@/entities/group'
import { useViewer } from '@/entities/viewer'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config'
import { cx, formatShortTimestamp } from '@/shared/lib'
import { Alert, Avatar, ButtonLink, EmptyState, PageLoader, Segmented } from '@/shared/ui'
import styles from './ChatList.module.css'

function preview(connection: Connection, viewerId: number | undefined): string {
  const message = connection.last_message
  if (!message) return connection.shared_courses.length > 0 ? connection.shared_courses.join(', ') : 'Say hi!'
  const prefix = message.sender_id === viewerId ? 'You: ' : ''
  if (message.session) return `${prefix}Proposed “${message.session.title}”`
  return `${prefix}${message.body}`
}

function PartnerChats() {
  const { data: viewer } = useViewer()
  const { data: connections, isPending, isError, error } = useConnections()

  if (isPending) return <PageLoader />
  if (isError) return <Alert tone="error">{errorMessage(error)}</Alert>
  if (connections.length === 0) {
    return (
      <div className={styles.empty}>
        <EmptyState
          compact
          icon={MessageCircle}
          title="No chats yet"
          text="A chat opens when a study request is accepted."
          action={
            <ButtonLink to={ROUTES.matches} size="sm">
              Find partners
            </ButtonLink>
          }
        />
      </div>
    )
  }

  return (
    <nav className={styles.list} aria-label="Chats">
      {connections.map((connection) => (
        <NavLink
          key={connection.id}
          to={ROUTES.chat(connection.id)}
          className={({ isActive }) => cx(styles.item, isActive && styles.active)}
        >
          <Avatar name={connection.partner.full_name} size={44} bot={connection.partner.is_bot} />
          <div className={styles.body}>
            <div className={styles.top}>
              <span className={styles.name}>{connection.partner.full_name}</span>
              <span className={styles.time}>
                {formatShortTimestamp(connection.last_message?.created_at ?? connection.created_at)}
              </span>
            </div>
            <p className={styles.preview}>{preview(connection, viewer?.id)}</p>
          </div>
        </NavLink>
      ))}
    </nav>
  )
}

/** Group chats live on the group page; this tab is a shortcut to them. */
function GroupChats() {
  const { data: groups, isPending, isError, error } = useGroups('mine')

  if (isPending) return <PageLoader />
  if (isError) return <Alert tone="error">{errorMessage(error)}</Alert>
  if (groups.length === 0) {
    return (
      <div className={styles.empty}>
        <EmptyState
          compact
          icon={Users}
          title="No group chats"
          text="Every study group has its own chat."
          action={
            <ButtonLink to={ROUTES.groups} size="sm">
              Browse groups
            </ButtonLink>
          }
        />
      </div>
    )
  }

  return (
    <nav className={styles.list} aria-label="Group chats">
      {groups.map((group) => (
        <Link key={group.id} to={ROUTES.group(group.id)} className={styles.item}>
          <span className={styles.groupIcon} aria-hidden="true">
            <Users size={19} />
          </span>
          <div className={styles.body}>
            <div className={styles.top}>
              <span className={styles.name}>{group.name}</span>
            </div>
            <p className={styles.preview}>
              {group.course} · {group.member_count} of {group.max_members} members
            </p>
          </div>
        </Link>
      ))}
    </nav>
  )
}

export function ChatList() {
  const [tab, setTab] = useState<'partners' | 'groups'>('partners')
  return (
    <>
      <div className={styles.tabs}>
        <Segmented
          label="Chat type"
          className={styles.segmented}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'partners', label: 'Partners' },
            { value: 'groups', label: 'Groups' },
          ]}
        />
      </div>
      <div className={styles.scroll}>{tab === 'partners' ? <PartnerChats /> : <GroupChats />}</div>
    </>
  )
}
