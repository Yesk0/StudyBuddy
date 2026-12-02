import { Check } from 'lucide-react'
import { Fragment } from 'react'
import { Link } from 'react-router'
import { ThemeToggle } from '@/features/toggle-theme'
import { ROUTES } from '@/shared/config'
import { cx } from '@/shared/lib'
import { Brand } from '@/shared/ui'
import styles from './AppHeader.module.css'

const STEP_LABELS = ['About you', 'Courses', 'Preferences']

/** Top bar for screens outside the main app: email check and the profile wizard. */
type AppHeaderProps = { variant: 'onboarding'; step: number; totalSteps: number } | { variant: 'guest' }

function Steps({ step, totalSteps }: { step: number; totalSteps: number }) {
  return (
    <ol className={styles.steps} aria-label={`Step ${step} of ${totalSteps}`}>
      {STEP_LABELS.slice(0, totalSteps).map((label, index) => {
        const number = index + 1
        const done = number < step
        const current = number === step
        return (
          <Fragment key={label}>
            {index > 0 && (
              <li className={cx(styles.line, number <= step && styles.lineDone)} aria-hidden="true" />
            )}
            <li
              className={cx(styles.step, current && styles.current, done && styles.done)}
              aria-current={current ? 'step' : undefined}
            >
              <span className={styles.dot}>
                {done ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : number}
              </span>
              <span className={styles.label}>{label}</span>
            </li>
          </Fragment>
        )
      })}
    </ol>
  )
}

export function AppHeader(props: AppHeaderProps) {
  return (
    <header className={styles.header}>
      <Link to={ROUTES.dashboard} className={styles.brand} aria-label="StudyBuddy home">
        <Brand />
      </Link>
      {props.variant === 'onboarding' && <Steps step={props.step} totalSteps={props.totalSteps} />}
      <div className={styles.end}>
        {props.variant === 'onboarding' && (
          <span className={styles.compact}>
            Step {props.step} of {props.totalSteps}
          </span>
        )}
        <ThemeToggle />
      </div>
    </header>
  )
}
