import { GraduationCap } from 'lucide-react'
import styles from './Logo.module.css'

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span className={styles.logo} style={{ width: size, height: size }} aria-hidden="true">
      <GraduationCap size={Math.round(size * 0.58)} strokeWidth={2.2} />
    </span>
  )
}
