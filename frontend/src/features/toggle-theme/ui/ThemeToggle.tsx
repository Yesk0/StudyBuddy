import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/shared/lib'
import styles from './ThemeToggle.module.css'

export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const [theme, toggle] = useTheme()
  const dark = theme === 'dark'
  const label = dark ? 'Light theme' : 'Dark theme'

  return (
    <button
      type="button"
      className={withLabel ? styles.labelled : styles.toggle}
      onClick={toggle}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={label}
    >
      {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
      {withLabel && <span>{label}</span>}
    </button>
  )
}
