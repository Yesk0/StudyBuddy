import { Plus } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'
import { useMyProfile } from '@/entities/profile'
import { CreateGroupForm } from '@/features/create-group'
import { ReceivedInvites } from '@/features/group-invites'
import { ROUTES } from '@/shared/config'
import { Button, Page } from '@/shared/ui'
import { DiscoverGroups, MyGroups } from '@/widgets/group-list'

export function GroupsPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const creating = params.get('create') === '1'
  const { data: profile } = useMyProfile()
  const myCourses = profile?.courses ?? []

  return (
    <Page
      title="Study groups"
      subtitle="3–4 students per course. Shared chat and group sessions."
      actions={
        !creating && (
          <Button size="lg" onClick={() => setParams({ create: '1' })}>
            <Plus size={17} aria-hidden="true" />
            Create group
          </Button>
        )
      }
    >
      {creating && profile && (
        <CreateGroupForm
          myCourses={myCourses}
          defaultCourse={params.get('course') ?? undefined}
          onCreated={(group) => navigate(ROUTES.group(group.id))}
          onCancel={() => setParams({})}
        />
      )}
      <ReceivedInvites />
      <MyGroups />
      <DiscoverGroups myCourses={myCourses} />
    </Page>
  )
}
