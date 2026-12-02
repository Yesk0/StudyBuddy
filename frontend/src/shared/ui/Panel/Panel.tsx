import type { LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/cx'
import styles from './Panel.module.css'

type PageProps = {
  title: string
  subtitle?: ReactNode
  icon?: LucideIcon
  actions?: ReactNode
  className?: string
  children: ReactNode
}

export function Page({ title, subtitle, icon: Icon, actions, className, children }: PageProps) {
  return (
    <motion.section
      className={cx(styles.page, className)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
    >
      <header className={styles.pageHeader}>
        <div className={styles.heading}>
          <h1 className={styles.title}>
            {Icon && <Icon className={styles.icon} size={22} strokeWidth={2} aria-hidden="true" />}
            {title}
          </h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </header>
      {children}
    </motion.section>
  )
}

type PanelProps = HTMLAttributes<HTMLDivElement> & { padded?: boolean }

export function Panel({ padded = true, className, ...props }: PanelProps) {
  return <div className={cx(styles.panel, padded && styles.padded, className)} {...props} />
}

type CardHeaderProps = { title: string; action?: ReactNode; className?: string }

/** Title row of a dashboard card or a panel section. */
export function CardHeader({ title, action, className }: CardHeaderProps) {
  return (
    <div className={cx(styles.cardHeader, className)}>
      <h2 className={styles.cardTitle}>{title}</h2>
      {action}
    </div>
  )
}
