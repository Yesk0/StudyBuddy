import { Link2 } from 'lucide-react'
import { toast } from 'sonner'
import { ROUTES } from '@/shared/config'
import { Button } from '@/shared/ui'

function inviteLink(): string {
  return `${window.location.origin}${ROUTES.register}`
}

/** Copies the sign-up link, so a student can bring classmates when nobody matches yet. */
export function InviteButton({ variant = 'secondary' }: { variant?: 'primary' | 'secondary' }) {
  const copy = async () => {
    const link = inviteLink()
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Invite link copied', { description: 'Send it to your classmates.' })
    } catch {
      // Clipboard access can be blocked (e.g. plain http); show the link to copy by hand.
      toast('Share this link with your classmates', { description: link, duration: 10000 })
    }
  }
  return (
    <Button size="md" variant={variant} onClick={copy}>
      <Link2 size={16} aria-hidden="true" />
      Copy invite link
    </Button>
  )
}
