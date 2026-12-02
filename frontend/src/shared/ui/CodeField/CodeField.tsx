import { useId, useState } from 'react'
import { cx } from '../../lib/cx'
import styles from './CodeField.module.css'

type CodeFieldProps = {
  title: string
  value: string
  onChange: (value: string) => void
  length?: number
  error?: string
  supportingText?: string
  autoFocus?: boolean
}

/**
 * A one-time code shown as separate cells. It is a single real input underneath,
 * so pasting, autofill and screen readers work as with any text field.
 */
export function CodeField({
  title,
  value,
  onChange,
  length = 6,
  error,
  supportingText,
  autoFocus,
}: CodeFieldProps) {
  const id = useId()
  const [focused, setFocused] = useState(Boolean(autoFocus))
  const supporting = error ?? supportingText
  const active = Math.min(value.length, length - 1)

  return (
    <div className={cx(styles.field, error && styles.error)}>
      <label htmlFor={id} className={styles.title}>
        {title}
      </label>
      <div className={styles.cells}>
        {Array.from({ length }, (_, index) => (
          <span
            key={index}
            className={cx(
              styles.cell,
              value[index] && styles.filled,
              focused && index === active && styles.current,
            )}
            aria-hidden="true"
          >
            {value[index] ?? ''}
          </span>
        ))}
        <input
          id={id}
          className={styles.input}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={length}
          autoFocus={autoFocus}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={supporting ? `${id}-supporting` : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, length))}
        />
      </div>
      {supporting && (
        <span id={`${id}-supporting`} className={styles.supporting}>
          {supporting}
        </span>
      )}
    </div>
  )
}
