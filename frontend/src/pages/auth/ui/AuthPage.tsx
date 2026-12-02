import { CalendarCheck, Compass, MessageCircle, Users } from 'lucide-react'
import { AuthForm } from '@/features/auth-by-email'
import { ThemeToggle } from '@/features/toggle-theme'
import { Logo } from '@/shared/ui'
import styles from './AuthPage.module.css'

const FEATURES = [
  {
    icon: Compass,
    title: 'Find partners by course',
    text: 'Matched on shared courses, free days and how you like to study.',
  },
  {
    icon: MessageCircle,
    title: 'Talk in real time',
    text: 'Chat with partners and plan sessions right in the conversation.',
  },
  {
    icon: Users,
    title: 'Study in small groups',
    text: 'Groups of 3–4 students for one course, with their own chat.',
  },
  {
    icon: CalendarCheck,
    title: 'Never miss a session',
    text: 'Email reminders a day before and one-click calendar export.',
  },
]

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  return (
    <div className={styles.layout}>
      <header className={styles.top}>
        <span className={styles.brand}>
          <Logo size={26} />
          StudyBuddy
        </span>
        <ThemeToggle />
      </header>
      <main className={styles.main}>
        <section className={styles.intro} aria-labelledby="intro-title">
          <p className={styles.kicker}>For university students</p>
          <h2 id="intro-title" className={styles.title}>
            Study with people who take the same courses.
          </h2>
          <ul className={styles.features}>
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className={styles.feature}>
                <Icon className={styles.featureIcon} size={18} aria-hidden="true" />
                <div>
                  <p className={styles.featureTitle}>{title}</p>
                  <p className={styles.featureText}>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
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
