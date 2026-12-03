import type { QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { connectionKeys, type Connection, type Message } from '@/entities/connection'
import type { GroupInvite } from '@/entities/group'
import type { StudyRequest } from '@/entities/study-request'
import { ROUTES } from '@/shared/config'
import type { RealtimeEvent } from '@/shared/api'

type Context = {
  viewerId: number | null
  queryClient: QueryClient
  navigate: (to: string) => void
}

function preview(text: string): string {
  return text.length > 80 ? `${text.slice(0, 77)}…` : text
}

/** Pop-up notices for things that happen while the student is looking at another page. */
export function showRealtimeToast(event: RealtimeEvent, { viewerId, queryClient, navigate }: Context) {
  switch (event.type) {
    case 'request.created': {
      const request = event.payload as StudyRequest
      if (request.receiver.user_id !== viewerId) return
      toast(`${request.sender.full_name} wants to study with you`, {
        description: request.course ?? (request.message ? preview(request.message) : undefined),
        action: { label: 'View', onClick: () => navigate(ROUTES.requests) },
      })
      return
    }
    case 'request.updated': {
      const request = event.payload as StudyRequest
      if (request.sender.user_id !== viewerId || request.status !== 'accepted') return
      toast.success(`${request.receiver.full_name} accepted your request`, {
        description: 'You can chat now.',
        action: request.connection_id
          ? { label: 'Open chat', onClick: () => navigate(ROUTES.chat(request.connection_id!)) }
          : undefined,
      })
      return
    }
    case 'group.invite': {
      const invite = event.payload as GroupInvite
      if (invite.user.user_id !== viewerId) return
      toast(`${invite.invited_by.full_name} invited you to ${invite.group_name}`, {
        description: invite.course,
        action: { label: 'View', onClick: () => navigate(ROUTES.groups) },
      })
      return
    }
    case 'message.created': {
      const message = event.payload as Message
      if (message.sender_id === viewerId || message.session) return
      const path = message.connection_id
        ? ROUTES.chat(message.connection_id)
        : message.group_id
          ? ROUTES.group(message.group_id)
          : null
      // The conversation is already on screen.
      if (!path || window.location.pathname === path) return
      const connections = queryClient.getQueryData<Connection[]>(connectionKeys.list)
      const partner = connections?.find((c) => c.id === message.connection_id)?.partner
      toast(partner ? partner.full_name : 'New message in your group', {
        description: preview(message.body),
        action: { label: 'Reply', onClick: () => navigate(path) },
      })
      return
    }
  }
}
