import { MessagesSquare, PenSquare } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useMyProfile } from '@/entities/profile'
import { PostForm } from '@/features/write-forum-post'
import { ROUTES } from '@/shared/config'
import { Button, Page } from '@/shared/ui'
import { ForumFeed } from '@/widgets/forum-feed'

export function ForumPage() {
  const navigate = useNavigate()
  const [writing, setWriting] = useState(false)
  const { data: profile } = useMyProfile()
  const myCourses = profile?.courses ?? []

  return (
    <Page
      icon={MessagesSquare}
      title="Forum"
      subtitle="Looking for someone to prepare for a midterm or final? Post it here."
      actions={
        !writing && (
          <Button size="md" onClick={() => setWriting(true)}>
            <PenSquare size={16} aria-hidden="true" />
            New post
          </Button>
        )
      }
    >
      {writing && profile && (
        <PostForm
          myCourses={myCourses}
          onSaved={(post) => navigate(ROUTES.forumPost(post.id))}
          onCancel={() => setWriting(false)}
        />
      )}
      <ForumFeed myCourses={myCourses} onWrite={() => setWriting(true)} />
    </Page>
  )
}
