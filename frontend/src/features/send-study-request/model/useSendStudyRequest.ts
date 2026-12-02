import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { matchKeys } from '@/entities/match'
import { createRequest, requestKeys } from '@/entities/study-request'

export function useSendStudyRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createRequest,
    onSuccess: (request) => {
      toast.success(`Request sent to ${request.receiver.full_name}`)
      queryClient.invalidateQueries({ queryKey: matchKeys.all })
      queryClient.invalidateQueries({ queryKey: requestKeys.all })
    },
  })
}
