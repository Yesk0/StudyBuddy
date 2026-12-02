import { Link } from 'react-router'
import { ThemeToggle } from '@/features/toggle-theme'
import { ROUTES } from '@/shared/config'
import { Logo, ProgressBar } from '@/shared/ui'
import styles from './AppHeader.module.css'

/** Top bar for screens outside the main app: sign-in, email check and the profile wizard. */
type AppHeaderProps = { variant: 'onboarding'; step: number; totalSteps: number } | { variant: 'guest' }

export function AppHeader(props: AppHeaderProps) {
  return (
    <header className={styles.header}>
      <Link to={ROUTES.dashboard} className={styles.brand}>
        <Logo size={26} />
        StudyBuddy
      </Link>
      <div className={styles.end}>
        {props.variant === 'onboarding' && (
          <div className={styles.progress}>
            <span>
              Step {props.step} of {props.totalSteps}
            </span>
            <ProgressBar value={props.step} max={props.totalSteps} />
          </div>
        )}
        <ThemeToggle />
      </div>
    </header>
  )
}
