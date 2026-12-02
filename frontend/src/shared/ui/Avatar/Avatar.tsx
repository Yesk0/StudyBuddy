import { Bot } from 'lucide-react'
import styles from './Avatar.module.css'

const PALETTE = [
  ['#6366f1', '#8b5cf6'],
  ['#ec4899', '#f97316'],
  ['#06b6d4', '#3b82f6'],
  ['#10b981', '#14b8a6'],
  ['#f59e0b', '#ef4444'],
  ['#8b5cf6', '#d946ef'],
  ['#0ea5e9', '#6366f1'],
  ['#22c55e', '#84cc16'],
] as const

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters =
    parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

function colorsFor(name: string) {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return PALETTE[Math.abs(hash) % PALETTE.length]
}

type AvatarProps = { name: string; size?: number; bot?: boolean }

export function Avatar({ name, size = 40, bot = false }: AvatarProps) {
  const [from, to] = colorsFor(name)
  return (
    <span
      className={styles.avatar}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        background: `linear-gradient(135deg, ${from}, ${to})`,
      }}
      aria-hidden="true"
    >
      {initials(name)}
      {/* Too small to read below 32px; the name then carries a BotBadge instead. */}
      {bot && size >= 32 && (
        <span className={styles.bot} style={{ width: size * 0.42, height: size * 0.42 }}>
          <Bot size={Math.max(9, Math.round(size * 0.26))} strokeWidth={2.4} />
        </span>
      )}
    </span>
  )
}
