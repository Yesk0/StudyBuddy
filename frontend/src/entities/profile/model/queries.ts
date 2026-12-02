import { useQuery } from '@tanstack/react-query'
import { getMyProfile, getStudentProfile } from '../api/profileApi'

export const profileKeys = {
  me: ['profile', 'me'] as const,
  student: (userId: number) => ['profile', 'student', userId] as const,
}

export function useMyProfile() {
  return useQuery({ queryKey: profileKeys.me, queryFn: getMyProfile })
}

/** Another student's public profile. */
export function useStudentProfile(userId: number) {
  return useQuery({ queryKey: profileKeys.student(userId), queryFn: () => getStudentProfile(userId) })
}
