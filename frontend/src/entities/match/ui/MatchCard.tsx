import { UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import {
  STUDY_DAY_OPTIONS,
  studyFormatLabel,
  studyTimesLabel,
  yearLabel,
} from '@/entities/profile/@x/student'
import { cx } from '@/shared/lib'
import { Avatar, Tag, TagList } from '@/shared/ui'
import type { MatchCandidate } from '../model/types'
import styles from './MatchCard.module.css'

/** Scores this high get the lime badge: lime marks what matters most. */
const STRONG_MATCH = 80

type MatchCardProps = {
  match: MatchCandidate
  /** Buttons at the bottom of the card. */
  actions?: ReactNode
  /** Content under the buttons, such as the request form. */
  below?: ReactNode
  /** Light up the score even below the strong-match threshold (the best match of the list). */
  highlight?: boolean
  /** Address of the student's profile page. */
  profileTo?: string
}

/** Answers "why this person?" in one glance: score, shared courses and overlapping days. */
export function MatchCard({
  match,
  actions,
  below,
  highlight = false,
  profileTo,
}: MatchCardProps) {
  const strong = highlight || match.score >= STRONG_MATCH
  return (
    <article className={styles.card}>
      <header className={styles.head}>
        <Avatar name={match.full_name} size={48} />
        <div className={styles.identity}>
          <h3 className={styles.name}>
            {match.full_name}
          </h3>
          <p className={styles.meta}>
            {yearLabel(match.year_of_study)} · {match.major}
          </p>
        </div>
        <span
          className={cx(styles.score, strong && styles.scoreStrong)}
          title="Based on shared courses, days and study format"
        >
          <strong>{match.score}%</strong>
          <span>match</span>
        </span>
      </header>

      {match.about && <p className={styles.about}>{match.about}</p>}

      <TagList aria-label="Shared courses">
        {match.shared_courses.map((course) => (
          <Tag key={course} tone="selected">
            {course}
          </Tag>
        ))}
      </TagList>

      <div className={styles.when}>
        <div
          className={styles.week}
          aria-label={`Common free days: ${match.shared_days.join(', ') || 'none'}`}
        >
          {STUDY_DAY_OPTIONS.map(({ value, label }) => (
            <span
              key={value}
              className={cx(styles.day, match.shared_days.includes(value) && styles.dayOn)}
              aria-hidden="true"
            >
              {label.slice(0, 2)}
            </span>
          ))}
        </div>
        <span className={styles.format}>
          {studyTimesLabel(match.study_times)} · {studyFormatLabel(match.study_format)}
        </span>
      </div>

      {(actions || profileTo) && (
        <div className={styles.actions}>
          {actions}
          {profileTo && (
            <Link
              to={profileTo}
              className={styles.profileLink}
              aria-label={`View ${match.full_name}'s profile`}
              title="View profile"
            >
              <UserRound size={18} aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
      {below && <div className={styles.below}>{below}</div>}
    </article>
  )
}
