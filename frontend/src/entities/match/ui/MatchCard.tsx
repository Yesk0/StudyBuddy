import type { ReactNode } from 'react'
import {
  STUDY_DAY_OPTIONS,
  studyFormatLabel,
  yearLabel,
} from '@/entities/profile/@x/student'
import { cx } from '@/shared/lib'
import { Avatar, BotBadge, Tag, TagList } from '@/shared/ui'
import type { MatchCandidate } from '../model/types'
import styles from './MatchCard.module.css'

type MatchCardProps = {
  match: MatchCandidate
  /** Status and buttons on the right of the row. */
  actions?: ReactNode
  /** Full-width content under the row, such as the request form. */
  below?: ReactNode
}

/** One row of the partner list: who, what you share, when, how well it fits. */
export function MatchCard({ match, actions, below }: MatchCardProps) {
  return (
    <article className={styles.row}>
      <div className={styles.grid}>
        <div className={styles.person}>
          <Avatar name={match.full_name} size={40} bot={match.is_bot} />
          <div className={styles.identity}>
            <h3 className={styles.name}>
              {match.full_name}
              {match.is_bot && <BotBadge />}
            </h3>
            <p className={styles.meta}>
              {yearLabel(match.year_of_study)} · {match.major}
            </p>
          </div>
        </div>

        <div className={styles.cell}>
          <span className={styles.cellLabel}>Shared courses</span>
          <TagList>
            {match.shared_courses.map((course) => (
              <Tag key={course} tone="selected">
                {course}
              </Tag>
            ))}
          </TagList>
        </div>

        <div className={styles.cell}>
          <span className={styles.cellLabel}>
            Common days · {studyFormatLabel(match.study_format).toLowerCase()}
          </span>
          <div className={styles.week} aria-label={`Common days: ${match.shared_days.join(', ') || 'none'}`}>
            {STUDY_DAY_OPTIONS.map(({ value, label }) => (
              <span
                key={value}
                className={cx(styles.day, match.shared_days.includes(value) && styles.dayOn)}
                aria-hidden="true"
              >
                {label[0]}
              </span>
            ))}
          </div>
        </div>

        <div className={styles.cell} title="Based on shared courses, days and study format">
          <span className={styles.cellLabel}>Match</span>
          <div className={styles.score}>
            <span className={styles.bar}>
              <span style={{ width: `${match.score}%` }} />
            </span>
            <span className={styles.scoreValue}>{match.score}%</span>
          </div>
        </div>

        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {below && <div className={styles.below}>{below}</div>}
    </article>
  )
}
