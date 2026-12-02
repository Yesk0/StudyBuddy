import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useMyProfile } from '@/entities/profile'
import { PostForm } from '@/features/write-forum-post'
import { ROUTES } from '@/shared/config'
import { Avatar, Button, Page, SearchField } from '@/shared/ui'
import { ForumFeed } from '@/widgets/forum-feed'
import styles from './ForumPage.module.css'

/** One-line start of a post; the full form opens with the title already typed. */
function QuickPost({ name, onStart }: { name: string; onStart: (title: string) => void }) {
  const [title, setTitle] = useState('')
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onStart(title.trim())
  }
  return (
    <form className={styles.quick} onSubmit={handleSubmit}>
      <Avatar name={name} size={40} self />
      <input
        className={styles.quickInput}
        aria-label="Post title"
        placeholder="Looking for someone to prepare for…"
        maxLength={120}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Button type="submit" size="lg">
        Post
      </Button>
    </form>
  )
}

export function ForumPage() {
  const navigate = useNavigate()
  const [draftTitle, setDraftTitle] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const { data: profile } = useMyProfile()
  const myCourses = profile?.courses ?? []
  const writing = draftTitle !== null

  return (
    <Page title="Forum" subtitle="Ask for a partner, share notes, find people before the exam.">
      <div className={styles.layout}>
        <div className={styles.main}>
          {profile &&
            (writing ? (
              <PostForm
                myCourses={myCourses}
                initialTitle={draftTitle}
                onSaved={(post) => navigate(ROUTES.forumPost(post.id))}
                onCancel={() => setDraftTitle(null)}
              />
            ) : (
              <QuickPost name={profile.full_name} onStart={setDraftTitle} />
            ))}
          <ForumFeed myCourses={myCourses} search={search} onWrite={() => setDraftTitle('')} />
        </div>
        <aside className={styles.aside}>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Search posts</h2>
            <SearchField
              className={styles.search}
              label="Search posts"
              placeholder="midterm, final, Calculus"
              value={search}
              onChange={setSearch}
            />
          </div>
          <div className={styles.tip}>
            <h2 className={styles.cardTitle}>Tip</h2>
            <p>Posts that name a course, a day and a place are the easiest to answer.</p>
          </div>
        </aside>
      </div>
    </Page>
  )
}
