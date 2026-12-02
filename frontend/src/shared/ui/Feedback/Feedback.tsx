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
      <Icon size={18} className={styles.alertIcon} aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}

type EmptyStateProps = {
  title: string
  text?: ReactNode
  action?: ReactNode
  icon?: LucideIcon
}

export function EmptyState({ title, text, action, icon: Icon }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      {Icon && (
        <span className={styles.emptyIcon} aria-hidden="true">
          <Icon size={28} strokeWidth={2} />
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

export function PageLoader() {
  return (
    <div className={styles.loader}>
      <Spinner />
    </div>
  )
}
