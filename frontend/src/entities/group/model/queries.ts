import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getGroup, listGroupInvites, listGroups } from '../api/groupApi'
import type { GroupScope } from './types'

export const groupKeys = {
  all: ['groups'] as const,
  list: (scope: GroupScope, course: string | null) => ['groups', 'list', scope, course ?? 'all'] as const,
  detail: (id: number) => ['groups', 'detail', id] as const,
  invites: ['groups', 'invites'] as const,
}

export function useGroups(scope: GroupScope, course: string | null = null) {
  return useQuery({
    queryKey: groupKeys.list(scope, course),
    queryFn: () => listGroups(scope, course),
    placeholderData: keepPreviousData,
  })
}

export function useGroupInvites() {
  return useQuery({ queryKey: groupKeys.invites, queryFn: listGroupInvites })
}

export function useGroup(groupId: number) {
  return useQuery({ queryKey: groupKeys.detail(groupId), queryFn: () => getGroup(groupId) })
}
