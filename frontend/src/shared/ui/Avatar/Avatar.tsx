import { Bot } from 'lucide-react'
import { cx } from '../../lib/cx'
import styles from './Avatar.module.css'

/** Five pastel tones; the tone comes from the name, so a student always gets the same colour. */
const TONES = ['blue', 'peach', 'mint', 'lilac', 'butter'] as const

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters =
    parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

function toneFor(name: string): (typeof TONES)[number] {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return TONES[Math.abs(hash) % TONES.length]
}

type AvatarProps = {
  name: string
  size?: number
  bot?: boolean
  /** The signed-in student: ink with lime letters. */
  self?: boolean
}

export function Avatar({ name, size = 40, bot = false, self = false }: AvatarProps) {
  return (
    <span
      className={cx(styles.avatar, self ? styles.self : styles[toneFor(name)])}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.31),
        fontSize: Math.round(size * 0.34),
      }}
      aria-hidden="true"
    >
      {initials(name)}
      {/* Too small to read below 32px; the name then carries a BotBadge instead. */}
      {bot && size >= 32 && (
        <span className={styles.bot}>
          <Bot size={Math.max(10, Math.round(size * 0.24))} strokeWidth={2.4} />
        </span>
      )}
    </span>
  )
}
