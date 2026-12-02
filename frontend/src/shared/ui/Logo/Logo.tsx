import { cx } from '../../lib/cx'
import mark from './logo-mark.svg'
import styles from './Logo.module.css'

type LogoProps = {
  size?: number
  /** "lime" puts an ink cap on a lime tile, used on dark surfaces. */
  tone?: 'ink' | 'lime'
}

/** The StudyBuddy mark: a graduation cap on a rounded tile. */
export function Logo({ size = 34, tone = 'ink' }: LogoProps) {
  const icon = Math.round(size * 0.53)
  return (
    <span
      className={cx(styles.tile, tone === 'lime' && styles.lime)}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.3) }}
      aria-hidden="true"
    >
      <span
        className={styles.icon}
        style={{ width: icon, height: icon, maskImage: `url("${mark}")`, WebkitMaskImage: `url("${mark}")` }}
      />
    </span>
  )
}

/** Mark plus the "StudyBuddy" wordmark; `inverted` writes it in white for dark panels. */
export function Brand({ size = 34, tone = 'ink', inverted = false }: LogoProps & { inverted?: boolean }) {
  return (
    <span className={styles.brand}>
      <Logo size={size} tone={tone} />
      <span
        className={cx(styles.word, inverted && styles.inverted)}
        style={{ fontSize: Math.round(size * 0.56) }}
      >
        StudyBuddy
      </span>
    </span>
  )
}
