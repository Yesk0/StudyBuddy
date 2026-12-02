import { MessageCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cx, formatFromNow, useNow } from '@/shared/lib'
import { Avatar, BotBadge, Tag } from '@/shared/ui'
import type { ForumPost } from '../model/types'
import styles from './PostCard.module.css'

type PostCardProps = {
  post: ForumPost
  /** Link to the full post; without it the whole text is shown (detail view). */
  to?: string
  /** Buttons on the right of the footer. */
  actions?: ReactNode
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

export function PostCard({ post, to, actions }: PostCardProps) {
  const now = useNow()
  return (
    <article className={styles.card}>
      <header className={styles.head}>
        <Avatar name={post.author.full_name} size={32} />
        <span className={styles.author}>{post.author.full_name}</span>
        {post.author.is_bot && <BotBadge />}
        <time className={styles.time} dateTime={post.created_at}>
          · {formatFromNow(post.created_at, now)}
        </time>
        {post.course && (
          <span className={styles.course}>
            <Tag>{post.course}</Tag>
          </span>
        )}
      </header>
      {to ? (
        <Link to={to} className={styles.title}>
          {post.title}
        </Link>
      ) : (
        <h1 className={styles.title}>{post.title}</h1>
      )}
      <p className={cx(styles.body, to && styles.excerpt)}>{post.body}</p>
      <footer className={styles.footer}>
        <span className={styles.comments}>
          <MessageCircle size={15} aria-hidden="true" />
          {plural(post.comment_count, 'comment')}
        </span>
        {actions && <div className={styles.actions}>{actions}</div>}
      </footer>
    </article>
  )
}
