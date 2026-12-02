import { BookOpen, CalendarDays, GraduationCap, Layers, MapPin, School } from 'lucide-react'
import type { ReactNode } from 'react'
import { Avatar, Tag, TagList } from '@/shared/ui'
import { studyDayLabel, studyFormatLabel, yearLabel } from '../model/constants'
import type { Profile } from '../model/types'
import styles from './ProfileDetails.module.css'

export function ProfileDetails({ profile, actions }: { profile: Profile; actions?: ReactNode }) {
  return (
    <>
      <div className={styles.cover} aria-hidden="true" />
      <div className={styles.head}>
        <span className={styles.avatar}>
          <Avatar name={profile.full_name} size={84} />
        </span>
        <div className={styles.identity}>
          <h2 className={styles.name}>{profile.full_name}</h2>
          <p className={styles.email}>{profile.email}</p>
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
      </dl>
    </>
  )
}
