import { Bot } from 'lucide-react'
import styles from './BotBadge.module.css'

/** Marks demo students run by the server, so nobody mistakes them for real people. */
export function BotBadge() {
  return (
    <span className={styles.badge} title="Demo student: answers automatically">
      <Bot size={12} strokeWidth={2.4} aria-hidden="true" />
      Demo bot
    </span>
  )
}
