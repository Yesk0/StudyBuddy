import { useMutation, useQueryClient } from '@tanstack/react-query'
import { messageKeys } from '@/entities/connection'
import {
  respondToSession,
  sessionKeys,
  sessionTarget,
  type SessionAction,
  type StudySession,
} from '@/entities/study-session'

export function useRespondToSession(session: StudySession) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (action: SessionAction) => respondToSession(session.id, action),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: sessionKeys.all })
      const target = sessionTarget(session)
      if (target.kind !== 'personal') {
        queryClient.invalidateQueries({ queryKey: messageKeys.thread(target) })
      }
    },
  })
}
