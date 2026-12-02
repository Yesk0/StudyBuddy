import { CalendarCheck, Compass, MessageCircle, Users } from 'lucide-react'
import { Link } from 'react-router'
import { AuthForm } from '@/features/auth-by-email'
import { ThemeToggle } from '@/features/toggle-theme'
import { ROUTES } from '@/shared/config'
import { Brand } from '@/shared/ui'
import styles from './AuthPage.module.css'

const FEATURES = [
  { icon: Compass, text: 'Matched on shared courses, free days and study format' },
  { icon: MessageCircle, text: 'Real-time chat with partners and groups' },
  { icon: Users, text: 'Small groups of 3–4 students for one course' },
  { icon: CalendarCheck, text: 'Email reminders and one-click calendar export' },
]

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  return (
    <div className={styles.layout}>
      <section className={styles.intro} aria-labelledby="intro-title">
        <Brand size={40} tone="lime" inverted />
        <div className={styles.pitch}>
          <span className={styles.kicker}>For university students</span>
          <h2 id="intro-title" className={styles.title}>
            Stop studying alone. <span className={styles.lime}>Find your buddy.</span>
          </h2>
          <p className={styles.lead}>
            Get matched with students in your courses who are free on the same days. Chat, plan
            sessions and prepare for exams together.
          </p>
        </div>
        <ul className={styles.features}>
          {FEATURES.map(({ icon: Icon, text }) => (
            <li key={text} className={styles.feature}>
              <span className={styles.featureIcon} aria-hidden="true">
                <Icon size={17} />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </section>

      <main className={styles.main}>
        <header className={styles.top}>
          <span className={styles.phoneBrand}>
            <Brand size={32} />
          </span>
          <span className={styles.switch}>
            {mode === 'register' ? 'Already have an account?' : 'New to StudyBuddy?'}{' '}
            <Link to={mode === 'register' ? ROUTES.login : ROUTES.register}>
              {mode === 'register' ? 'Log in' : 'Sign up'}
            </Link>
          </span>
          <ThemeToggle />
        </header>
        <div className={styles.formWrap}>
          <AuthForm mode={mode} />
        </div>
      </main>
    </div>
  )
}

export function LoginPage() {
  return <AuthPage mode="login" />
}

export function RegisterPage() {
  return <AuthPage mode="register" />
}
