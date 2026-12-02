import { ConfirmButton } from '@/shared/ui'
import { useDeleteSession } from '../model/useSaveSession'

/** Only for personal sessions; shared ones are cancelled so the others are told. */
export function DeleteSessionButton({ sessionId }: { sessionId: number }) {
  const remove = useDeleteSession(sessionId)
  return (
    <ConfirmButton
      size="md"
      confirmLabel="Delete session"
      disabled={remove.isPending}
      onConfirm={() => remove.mutate()}
    >
      Delete
    </ConfirmButton>
  )
}
