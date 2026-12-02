import { Check, CircleCheckBig } from 'lucide-react'
import { motion } from 'motion/react'
import { useNavigate } from 'react-router'
import { ROUTES } from '@/shared/config'
import { Button, FormCard } from '@/shared/ui'
import styles from './ProfileReady.module.css'

const PROFILE_INCLUDES = ['University email', 'Major and courses', 'Study format and available days']

export function ProfileReady({ onEdit }: { onEdit: () => void }) {
  const navigate = useNavigate()
  return (
    <FormCard
      title="Your profile is ready"
      subtitle="You’re all set to find your first study partner."
      submitLabel="Go to my dashboard"
      onSubmit={() => navigate(ROUTES.dashboard)}
      footerStart={
        <Button variant="ghost" size="md" onClick={onEdit}>
          Edit profile
        </Button>
      }
    >
      <motion.div
        className={styles.badge}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      >
        <CircleCheckBig size={30} aria-hidden="true" />
      </motion.div>
      <h2 className={styles.heading}>Nice work!</h2>
      <p className={styles.text}>
        Your StudyBuddy profile is complete. We’ll use your courses and study preferences to find a
        good study partner.
      </p>
      <div className={styles.summary}>
        <h3 className={styles.summaryTitle}>Profile includes</h3>
        <ul className={styles.list}>
          {PROFILE_INCLUDES.map((item) => (
            <li key={item} className={styles.item}>
              <span className={styles.check}>
                <Check size={12} strokeWidth={3} aria-hidden="true" />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </FormCard>
  )
}
