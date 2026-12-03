import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  groupKeys,
  inviteToGroup,
  respondToInvite,
  type GroupDetail,
  type JoinAction,
} from '@/entities/group'
import { matchKeys } from '@/entities/match'
import { sessionKeys } from '@/entities/study-session'

function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: groupKeys.all })
    queryClient.invalidateQueries({ queryKey: sessionKeys.all })
    queryClient.invalidateQueries({ queryKey: matchKeys.all })
  }
}

/** The owner invites a student. */
export function useInviteStudent(groupId: number) {
  const onSettled = useRefresh()
  return useMutation({ mutationFn: (userId: number) => inviteToGroup(groupId, userId), onSettled })
}

/**
 * The student accepts or declines; the owner can withdraw ("cancel").
 * `onDone` runs even after the invitation card has left the screen, which `mutate(..., { onSuccess })`
 * would not: answering removes the card.
 */
export function useRespondToInvite(
  inviteId: number,
  onDone?: (action: JoinAction, group: GroupDetail) => void,
) {
  const onSettled = useRefresh()
  return useMutation({
    mutationFn: (action: JoinAction) => respondToInvite(inviteId, action),
    onSuccess: (group, action) => onDone?.(action, group),
    onSettled,
  })
}
