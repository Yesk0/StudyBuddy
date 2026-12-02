import { Plus, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { studyDayLabel } from '@/entities/profile/@x/student'
import { cx } from '@/shared/lib'
import { Avatar, Tag } from '@/shared/ui'
import type { Group } from '../model/types'
import styles from './GroupCard.module.css'

/** The organiser, a tile per other member and an empty slot per free spot. */
export function GroupSeats({ group, dark = false }: { group: Group; dark?: boolean }) {
  const others = Math.max(0, group.member_count - 1)
  const free = Math.max(0, group.max_members - group.member_count)
  return (
    <div
      className={cx(styles.seats, dark && styles.seatsDark)}
      aria-label={`${group.member_count} of ${group.max_members} members`}
    >
      <span title={`Organiser: ${group.owner.full_name}`}>
        <Avatar name={group.owner.full_name} size={40} bot={group.owner.is_bot} />
      </span>
      {Array.from({ length: others }, (_, index) => (
        <span key={`m${index}`} className={styles.member} aria-hidden="true">
          <UserRound size={17} />
        </span>
      ))}
      {Array.from({ length: free }, (_, index) => (
        <span key={`f${index}`} className={styles.free} aria-hidden="true">
          <Plus size={13} />
        </span>
      ))}
    </div>
  )
}

type GroupCardProps = {
  group: Group
  /** Group page address; the name becomes a link when given. */
  to?: string
  footer?: ReactNode
}

export function GroupCard({ group, to, footer }: GroupCardProps) {
  const free = group.max_members - group.member_count

  return (
    <article className={styles.card}>
      <div className={styles.top}>
        <Tag>{group.course}</Tag>
        <span className={cx(styles.spots, free <= 0 && styles.full)}>
          {free <= 0 ? 'Full' : `${free} ${free === 1 ? 'spot' : 'spots'} left`}
        </span>
      </div>
      <div>
        {to ? (
          <Link to={to} className={styles.name}>
            {group.name}
          </Link>
        ) : (
          <h3 className={styles.name}>{group.name}</h3>
        )}
        {group.description && <p className={styles.description}>{group.description}</p>}
      </div>
      <GroupSeats group={group} />
      <p className={styles.meta}>
        By {group.owner.full_name}
        {group.common_days.length > 0
          ? ` · everyone is free on ${group.common_days.map(studyDayLabel).join(', ')}`
          : ' · no day suits everyone yet'}
      </p>
      {footer && <div className={styles.footer}>{footer}</div>}
    </article>
  )
}
