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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      <header className={styles.pageHeader}>
        <div className={styles.heading}>
          {Icon && (
            <span className={styles.icon} aria-hidden="true">
              <Icon size={22} strokeWidth={2.2} />
            </span>
          )}
          <div>
            <h1 className={styles.title}>{title}</h1>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
        </div>
        {actions}
      </header>
      {children}
    </motion.section>
  )
}

type PanelProps = HTMLAttributes<HTMLDivElement> & { padded?: boolean }

export function Panel({ padded = true, className, ...props }: PanelProps) {
  return <div className={cx(styles.panel, padded && styles.padded, className)} {...props} />
}
