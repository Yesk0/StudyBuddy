export type StudyFormat = 'in_person' | 'online' | 'either'

export type StudyDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export type StudyTime = 'morning' | 'afternoon' | 'evening'

export type ProfileDraft = {
  fullName: string
  email: string
  university: string
  yearOfStudy: string
  major: string
  courses: string[]
  studyFormat: StudyFormat
  studyDays: StudyDay[]
  /** Empty means any time of the day. */
  studyTimes: StudyTime[]
  about: string
  studyStyle: string
}

export type ProfileDto = {
  full_name: string
  university: string
  year_of_study: number
  major: string
  courses: string[]
  study_format: StudyFormat
  study_days: StudyDay[]
  study_times: StudyTime[]
  about: string
  study_style: string
}

/** The public part of a profile that other students can see. */
export type ProfileSummary = {
  user_id: number
  full_name: string
  university: string
  year_of_study: number
  major: string
}

/** Another student's profile: everything but the email address. */
export type PublicProfile = ProfileSummary & {
  courses: string[]
  study_format: StudyFormat
  study_days: StudyDay[]
  study_times: StudyTime[]
  about: string
  study_style: string
}

export type Profile = ProfileSummary & {
  email: string
  courses: string[]
  study_format: StudyFormat
  study_days: StudyDay[]
  study_times: StudyTime[]
  about: string
  study_style: string
}
