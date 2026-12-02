import { AlertCircle, CheckCircle2, Info, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import styles from './Feedback.module.css'

export function Badge({ count, label }: { count: number; label?: string }) {
  if (count <= 0) return null
  return (
    <span className={styles.badge} aria-label={label}>
      {count > 99 ? '99+' : count}
    </span>
  )
}

type AlertProps = {
  tone?: 'error' | 'info' | 'success'
  className?: string
  children: ReactNode
}

const ALERT_ICONS = { error: AlertCircle, info: Info, success: CheckCircle2 } as const

export function Alert({ tone = 'info', className, children }: AlertProps) {
  const Icon = ALERT_ICONS[tone]
  return (
    <div
      className={cx(styles.alert, styles[tone], className)}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <Icon size={16} className={styles.alertIcon} aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}

type EmptyStateProps = {
  title: string
  text?: ReactNode
  action?: ReactNode
  icon?: LucideIcon
  compact?: boolean
}

export function EmptyState({ title, text, action, icon: Icon, compact = false }: EmptyStateProps) {
  return (
    <div className={cx(styles.empty, compact && styles.emptyCompact)}>
      {Icon && (
        <span className={styles.emptyIcon} aria-hidden="true">
          <Icon size={compact ? 18 : 22} strokeWidth={1.8} />
        </span>
      )}
      <p className={styles.emptyTitle}>{title}</p>
      {text && <p className={styles.emptyText}>{text}</p>}
      {action && <div className={styles.emptyAction}>{action}</div>}
    </div>
  )
}

export function Spinner() {
  return <span className={styles.spinner} role="status" aria-label="Loading" />
}

/** Placeholder rows while a list loads, shaped like the content that is coming. */
export function Skeleton({ rows = 3, height = 72 }: { rows?: number; height?: number }) {
  return (
    <div className={styles.skeletons} role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <span key={index} className={styles.skeleton} style={{ height }} />
      ))}
    </div>
  )
}

export function PageLoader() {
  return (
    <div className={styles.loader}>
      <Spinner />
    </div>
  )
}
