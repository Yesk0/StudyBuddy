import { CalendarCheck, MessageCircle, Sparkles, Users } from 'lucide-react'
import { motion } from 'motion/react'
import { AuthForm } from '@/features/auth-by-email'
import { ThemeToggle } from '@/features/toggle-theme'
import { Avatar, Logo } from '@/shared/ui'
import styles from './AuthPage.module.css'

const FEATURES = [
  { icon: Sparkles, text: 'Smart matching by courses, free days and study format' },
  { icon: MessageCircle, text: 'Real-time chat with your study partners' },
  { icon: Users, text: 'Study groups of 3–4 students for every course' },
  { icon: CalendarCheck, text: 'Planned sessions with email reminders and calendar export' },
]

function Hero() {
  return (
    <section className={styles.hero}>
      <div className={styles.heroBrand}>
        <Logo size={40} />
        StudyBuddy
      </div>
      <div className={styles.heroBody}>
        <h2 className={styles.heroTitle}>Find your study buddy and ace the exams together.</h2>
        <ul className={styles.features}>
          {FEATURES.map(({ icon: Icon, text }) => (
            <li key={text}>
              <span className={styles.featureIcon}>
                <Icon size={18} aria-hidden="true" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>
      <motion.div
        className={styles.preview}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        aria-hidden="true"
      >
        <Avatar name="Aigerim Sarsenbayeva" size={44} />
        <div className={styles.previewText}>
          <strong>Aigerim S.</strong>
          <span>Databases · Mon, Wed, Fri</span>
        </div>
        <span className={styles.previewScore}>94%</span>
      </motion.div>
    </section>
  )
}

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  return (
    <div className={styles.layout}>
      <Hero />
      <main className={styles.main}>
        <div className={styles.topBar}>
          <span className={styles.mobileBrand}>
            <Logo size={32} />
            StudyBuddy
          </span>
          <ThemeToggle />
        </div>
        <motion.div
          className={styles.formWrap}
          key={mode}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <AuthForm mode={mode} />
        </motion.div>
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
