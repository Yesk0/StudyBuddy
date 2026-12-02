import { Bot } from 'lucide-react'
import styles from './Avatar.module.css'

/** Muted tones; the hue comes from the name, so a student always gets the same colour. */
const HUES = [221, 262, 330, 12, 32, 152, 186, 200] as const

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters =
    parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

function hueFor(name: string): number {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return HUES[Math.abs(hash) % HUES.length]
}

type AvatarProps = { name: string; size?: number; bot?: boolean }

export function Avatar({ name, size = 40, bot = false }: AvatarProps) {
  return (
    <span
      className={styles.avatar}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        ['--hue' as string]: hueFor(name),
      }}
      aria-hidden="true"
    >
      {initials(name)}
      {/* Too small to read below 32px; the name then carries a BotBadge instead. */}
      {bot && size >= 32 && (
        <span className={styles.bot}>
          <Bot size={Math.max(10, Math.round(size * 0.26))} strokeWidth={2.4} />
        </span>
      )}
    </span>
  )
}
