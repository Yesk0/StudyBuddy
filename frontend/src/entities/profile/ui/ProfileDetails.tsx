import {
  BookOpen,
  CalendarDays,
  Clock,
  GraduationCap,
  Layers,
  Lightbulb,
  MapPin,
  School,
  Sparkles,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Avatar, Tag, TagList } from '@/shared/ui'
import { studyDayLabel, studyFormatLabel, studyTimesLabel, yearLabel } from '../model/constants'
import type { Profile, PublicProfile } from '../model/types'
import styles from './ProfileDetails.module.css'

type ProfileDetailsProps = {
  /** The student's own profile (with email) or another student's public one. */
  profile: Profile | PublicProfile
  actions?: ReactNode
}

export function ProfileDetails({ profile, actions }: ProfileDetailsProps) {
  return (
    <>
      <div className={styles.head}>
        <span className={styles.avatar}>
          <Avatar name={profile.full_name} size={56} />
        </span>
        <div className={styles.identity}>
          <h2 className={styles.name}>{profile.full_name}</h2>
          {'email' in profile ? (
            <p className={styles.email}>{profile.email}</p>
          ) : (
            <p className={styles.email}>
              {yearLabel(profile.year_of_study)} · {profile.major}
            </p>
          )}
        </div>
        {actions}
      </div>
      <dl className={styles.facts}>
        <dt className={styles.label}>
          <School size={15} aria-hidden="true" /> University
        </dt>
        <dd className={styles.value}>{profile.university}</dd>
        <dt className={styles.label}>
          <GraduationCap size={15} aria-hidden="true" /> Year of study
        </dt>
        <dd className={styles.value}>{yearLabel(profile.year_of_study)}</dd>
        <dt className={styles.label}>
          <Layers size={15} aria-hidden="true" /> Major or program
        </dt>
        <dd className={styles.value}>{profile.major}</dd>
        <dt className={styles.label}>
          <BookOpen size={15} aria-hidden="true" /> Courses
        </dt>
        <dd className={styles.value}>
          <TagList>
            {profile.courses.map((course) => (
              <Tag key={course} tone="selected">
                {course}
              </Tag>
            ))}
          </TagList>
        </dd>
        <dt className={styles.label}>
          <MapPin size={15} aria-hidden="true" /> Prefers to study
        </dt>
        <dd className={styles.value}>{studyFormatLabel(profile.study_format)}</dd>
        <dt className={styles.label}>
          <CalendarDays size={15} aria-hidden="true" /> Best days
        </dt>
        <dd className={styles.value}>
          <TagList>
            {profile.study_days.map((day) => (
              <Tag key={day}>{studyDayLabel(day)}</Tag>
            ))}
          </TagList>
        </dd>
        <dt className={styles.label}>
          <Clock size={15} aria-hidden="true" /> Time of day
        </dt>
        <dd className={styles.value}>{studyTimesLabel(profile.study_times ?? [])}</dd>
        {profile.about && (
          <>
            <dt className={styles.label}>
              <Sparkles size={15} aria-hidden="true" /> Interests
            </dt>
            <dd className={styles.value}>{profile.about}</dd>
          </>
        )}
        {profile.study_style && (
          <>
            <dt className={styles.label}>
              <Lightbulb size={15} aria-hidden="true" /> How I study
            </dt>
            <dd className={styles.value}>{profile.study_style}</dd>
          </>
        )}
      </dl>
    </>
  )
}
