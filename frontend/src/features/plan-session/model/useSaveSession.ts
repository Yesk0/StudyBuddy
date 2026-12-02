import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { connectionKeys, messageKeys } from '@/entities/connection'
import {
  createSession,
  deleteSession,
  sessionKeys,
  updateSession,
  type SessionTarget,
  type StudySessionDto,
} from '@/entities/study-session'

/** Creates a session for the target, or saves changes when `sessionId` is given. */
export function useSaveSession(target: SessionTarget, sessionId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: StudySessionDto) =>
      sessionId === undefined ? createSession(target, dto) : updateSession(sessionId, dto),
    onSuccess: () => {
      toast.success(sessionId === undefined ? 'Session planned' : 'Session updated')
      queryClient.invalidateQueries({ queryKey: sessionKeys.all })
      if (target.kind !== 'personal') {
        queryClient.invalidateQueries({ queryKey: messageKeys.thread(target) })
        queryClient.invalidateQueries({ queryKey: connectionKeys.list })
      }
    },
  })
}

export function useDeleteSession(sessionId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => deleteSession(sessionId),
    onSuccess: () => {
      toast.success('Session deleted')
      queryClient.invalidateQueries({ queryKey: sessionKeys.all })
    },
  })
}
