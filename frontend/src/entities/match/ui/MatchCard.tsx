import { BookOpen, CalendarDays, MapPin, Monitor, Shuffle } from 'lucide-react'
import { motion } from 'motion/react'
import type { CSSProperties, ReactNode } from 'react'
import {
  STUDY_DAY_OPTIONS,
  studyFormatLabel,
  yearLabel,
  type StudyFormat,
} from '@/entities/profile/@x/student'
import { cx } from '@/shared/lib'
import { Avatar, BotBadge, Tag, TagList } from '@/shared/ui'
import type { MatchCandidate } from '../model/types'
import styles from './MatchCard.module.css'

const FORMAT_ICONS: Record<StudyFormat, typeof MapPin> = {
  in_person: MapPin,
  online: Monitor,
  either: Shuffle,
}

type MatchCardProps = {
  match: MatchCandidate
  footer?: ReactNode
  index?: number
}

export function MatchCard({ match, footer, index = 0 }: MatchCardProps) {
  const FormatIcon = FORMAT_ICONS[match.study_format]
  return (
    <motion.article
      className={styles.card}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.04, duration: 0.3 }}
    >
      <div className={styles.head}>
        <Avatar name={match.full_name} size={52} bot={match.is_bot} />
        <div className={styles.identity}>
          <h3 className={styles.name}>
            {match.full_name}
            {match.is_bot && <BotBadge />}
          </h3>
          <p className={styles.meta}>
            {[yearLabel(match.year_of_study), match.major, match.university].join(' · ')}
          </p>
        </div>
        <div
          className={styles.score}
          style={{ '--score': match.score } as CSSProperties}
          title="Based on shared courses, days and study format"
        >
          <span className={styles.scoreValue}>{match.score}%</span>
        </div>
      </div>

      <div className={styles.section}>
        <span className={styles.sectionLabel}>
          <BookOpen size={14} aria-hidden="true" /> Shared courses
        </span>
        <TagList>
          {match.shared_courses.map((course) => (
            <Tag key={course} tone="selected">
              {course}
            </Tag>
          ))}
        </TagList>
      </div>

      <div className={styles.row}>
        <div className={styles.section}>
          <span className={styles.sectionLabel}>
            <CalendarDays size={14} aria-hidden="true" /> Common days
          </span>
          <div className={styles.week} aria-label="Common study days">
            {STUDY_DAY_OPTIONS.map(({ value, label }) => {
              const shared = match.shared_days.includes(value)
              return (
                <span
                  key={value}
                  className={cx(styles.day, shared && styles.dayShared)}
                  aria-hidden={!shared}
                >
                  {label.slice(0, 2)}
                </span>
              )
            })}
          </div>
        </div>
        <div className={styles.section}>
          <span className={styles.sectionLabel}>Prefers</span>
          <span className={styles.format}>
            <FormatIcon size={15} aria-hidden="true" />
            {studyFormatLabel(match.study_format)}
          </span>
        </div>
      </div>

      {footer && <div className={styles.footer}>{footer}</div>}
    </motion.article>
  )
}
