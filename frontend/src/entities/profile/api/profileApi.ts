import { ApiError, putJson, request } from '@/shared/api'
import type { Profile, ProfileDto, PublicProfile } from '../model/types'

export async function getMyProfile(): Promise<Profile | null> {
  try {
    return await request<Profile>('/profiles/me')
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export function getStudentProfile(userId: number): Promise<PublicProfile> {
  return request<PublicProfile>(`/profiles/${userId}`)
}

export function saveMyProfile(dto: ProfileDto): Promise<Profile> {
  return putJson<Profile>('/profiles/me', dto)
}
