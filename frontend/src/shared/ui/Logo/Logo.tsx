import styles from './Logo.module.css'

/** The StudyBuddy mark: a rounded "D" (a desk, a page) with a dot for the buddy. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      className={styles.logo}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="currentColor" />
      <path
        d="M18 22h18a10 10 0 0 1 0 20H18z"
        stroke="var(--color-on-primary)"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle cx="44" cy="22" r="5" fill="var(--color-on-primary)" />
    </svg>
  )
}
