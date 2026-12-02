import { useState } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config'
import { FormCard, TextField } from '@/shared/ui'
import { useAuthByEmail } from '../model/useAuthByEmail'
import styles from './AuthForm.module.css'

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
/** StudyBuddy is for KBTU students; the server enforces the same rule. */
const KBTU_DOMAIN = 'kbtu.kz'

function emailError(email: string, mode: 'login' | 'register'): string | undefined {
  const value = email.trim().toLowerCase()
  if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email'
  if (mode === 'register' && value.split('@')[1] !== KBTU_DOMAIN) {
    return `StudyBuddy is for KBTU students: sign up with name@${KBTU_DOMAIN}`
  }
  return undefined
}

const MIN_PASSWORD_LENGTH = 8

type Errors = { email?: string; password?: string; confirm?: string }

const COPY = {
  login: {
    title: 'Welcome back',
    subtitle: 'Sign in to find study partners for your courses.',
    submit: 'Sign in',
    switchText: 'New to StudyBuddy?',
    switchLink: 'Create an account',
    switchTo: ROUTES.register,
  },
  register: {
    title: 'Create your account',
    subtitle: 'Use your university email. We will send a 6-digit code to confirm it.',
    submit: 'Sign up',
    switchText: 'Already have an account?',
    switchLink: 'Sign in',
    switchTo: ROUTES.login,
  },
}

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const copy = COPY[mode]
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const auth = useAuthByEmail(mode)

  const handleSubmit = () => {
    const next: Errors = {}
    const invalidEmail = emailError(email, mode)
    if (invalidEmail) next.email = invalidEmail
    if (password.length < MIN_PASSWORD_LENGTH)
      next.password = `Use at least ${MIN_PASSWORD_LENGTH} characters`
    if (mode === 'register' && confirm !== password) next.confirm = 'Passwords do not match'
    setErrors(next)
    if (Object.keys(next).length === 0) auth.mutate({ email: email.trim(), password })
  }

  return (
    <FormCard
      compact
      plain
      title={copy.title}
      subtitle={copy.subtitle}
      submitLabel={copy.submit}
      onSubmit={handleSubmit}
      submitting={auth.isPending}
      error={auth.isError ? errorMessage(auth.error) : null}
      footerStart={
        <p className={styles.switch}>
          {copy.switchText} <Link to={copy.switchTo}>{copy.switchLink}</Link>
        </p>
      }
    >
      <div className={styles.fields}>
        <TextField
          title="University email"
          type="email"
          placeholder="name@kbtu.kz"
          autoComplete="email"
          value={email}
          error={errors.email}
          onChange={(value) => {
            setEmail(value)
            setErrors((current) => ({ ...current, email: undefined }))
          }}
        />
        <TextField
          title="Password"
          type="password"
          placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
          autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
          value={password}
          error={errors.password}
          onChange={(value) => {
            setPassword(value)
            setErrors((current) => ({ ...current, password: undefined }))
          }}
        />
        {mode === 'register' && (
          <TextField
            title="Repeat password"
            type="password"
            placeholder="Repeat your password"
            autoComplete="new-password"
            value={confirm}
            error={errors.confirm}
            onChange={(value) => {
              setConfirm(value)
              setErrors((current) => ({ ...current, confirm: undefined }))
            }}
          />
        )}
      </div>
    </FormCard>
  )
}
