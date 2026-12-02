import { Search } from 'lucide-react'
import { cx } from '../../lib/cx'
import styles from './SearchField.module.css'

type SearchFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

/** Search box with a magnifier; the label is for screen readers only. */
export function SearchField({ label, value, onChange, placeholder, className }: SearchFieldProps) {
  return (
    <label className={cx(styles.search, className)}>
      <Search size={18} className={styles.icon} aria-hidden="true" />
      <span className={styles.hidden}>{label}</span>
      <input
        type="search"
        className={styles.input}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
