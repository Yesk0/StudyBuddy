import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { connectionKeys } from '@/entities/connection'
import { matchKeys } from '@/entities/match'
import { requestKeys, respondToRequest, type RequestAction } from '@/entities/study-request'

export function useRespondToRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ requestId, action }: { requestId: number; action: RequestAction }) =>
      respondToRequest(requestId, action),
    onSuccess: (request, { action }) => {
      if (action === 'accept') {
        toast.success(`You and ${request.sender.full_name} are study partners now`)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: requestKeys.all })
      queryClient.invalidateQueries({ queryKey: matchKeys.all })
      queryClient.invalidateQueries({ queryKey: connectionKeys.all })
    },
  })
}
