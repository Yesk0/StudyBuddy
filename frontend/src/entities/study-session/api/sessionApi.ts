import { postJson, putJson, request } from '@/shared/api'
import type {
  SessionScope,
  StudySession,
  StudySessionDto,
  StudySessionListItem,
} from '../model/types'

/** Where a session is planned: a one-to-one chat, a study group, or just for oneself. */
export type SessionTarget = { kind: 'connection' | 'group'; id: number } | { kind: 'personal' }

export function createSession(target: SessionTarget, dto: StudySessionDto): Promise<StudySession> {
  if (target.kind === 'personal') return postJson<StudySession>('/sessions', dto)
  const base = target.kind === 'group' ? 'groups' : 'connections'
  return postJson<StudySession>(`/${base}/${target.id}/sessions`, dto)
}

export function updateSession(sessionId: number, dto: StudySessionDto): Promise<StudySession> {
  return putJson<StudySession>(`/sessions/${sessionId}`, dto)
}

export function deleteSession(sessionId: number): Promise<void> {
  return request<void>(`/sessions/${sessionId}`, { method: 'DELETE' })
}

export function listSessions(scope: SessionScope): Promise<StudySessionListItem[]> {
  return request<StudySessionListItem[]>(`/sessions?scope=${scope}`)
}

export type SessionAction = 'accept' | 'decline' | 'cancel'

export function respondToSession(sessionId: number, action: SessionAction): Promise<StudySession> {
  return postJson<StudySession>(`/sessions/${sessionId}/${action}`)
}
