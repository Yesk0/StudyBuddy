import { Children, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../lib/cx'
import styles from './Chip.module.css'

/**
 * Wraps bare text in a span that is cut with an ellipsis, so a long course name never pushes the
 * pill out of its card; icons next to the text keep their size.
 */
function truncatable(children: ReactNode): ReactNode {
  return Children.map(children, (child) =>
    typeof child === 'string' || typeof child === 'number' ? (
      <span className={styles.label}>{child}</span>
    ) : (
      child
    ),
  )
}

/** The full text for a tooltip, when the pill holds nothing but text. */
function fullText(children: ReactNode): string | undefined {
  const parts = Children.toArray(children)
  return parts.every((part) => typeof part === 'string' || typeof part === 'number')
    ? parts.join('')
    : undefined
}

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean
  compact?: boolean
}

export function Chip({ selected = false, compact = false, className, title, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      className={cx(styles.chip, selected && styles.selected, compact && styles.compact, className)}
      title={title ?? fullText(children)}
      {...props}
    >
      {truncatable(children)}
    </button>
  )
}

export function ChipGroup({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx(styles.group, className)} {...props} />
}

export type TagTone =
  | 'neutral'
  | 'selected'
  | 'success'
  | 'warning'
  | 'danger'
  | 'primary'
  | 'muted'

/** Non-interactive pill for statuses and lists of courses or days. */
export function Tag({ tone = 'neutral', children }: { tone?: TagTone; children: ReactNode }) {
  return (
    <span
      className={cx(styles.tag, tone !== 'neutral' && styles[`tag-${tone}`])}
      title={fullText(children)}
    >
      {truncatable(children)}
    </span>
  )
}

export function TagList({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx(styles.tags, className)} {...props} />
}
