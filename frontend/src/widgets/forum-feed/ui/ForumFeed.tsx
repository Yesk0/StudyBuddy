import { MessagesSquare } from 'lucide-react'
import { useState } from 'react'
import { PostCard, useForumPosts } from '@/entities/forum-post'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config'
import { useDebounced } from '@/shared/lib'
import { Alert, Button, ButtonLink, Chip, ChipGroup, EmptyState, Panel, Skeleton } from '@/shared/ui'
import styles from './ForumFeed.module.css'

type View = 'latest' | 'mine' | 'unanswered'

type ForumFeedProps = {
  myCourses: string[]
  search: string
  /** Opens the new-post form. */
  onWrite: () => void
}

export function ForumFeed({ myCourses, search, onWrite }: ForumFeedProps) {
  const [view, setView] = useState<View>('latest')
  const [course, setCourse] = useState<string | null>(null)
  const debouncedSearch = useDebounced(search)
  const posts = useForumPosts({ course, search: debouncedSearch })
  const loaded = posts.data?.pages.flat() ?? []
  const items = loaded.filter((post) => {
    if (view === 'mine') return post.course !== null && myCourses.includes(post.course)
    if (view === 'unanswered') return post.comment_count === 0
    return true
  })
  const filtered = Boolean(debouncedSearch || course) || view !== 'latest'

  const pick = (next: View) => {
    setView(next)
    setCourse(null)
  }

  return (
    <>
      <ChipGroup className={styles.filters} aria-label="Filter posts">
        <Chip selected={view === 'latest' && !course} aria-pressed={view === 'latest' && !course} onClick={() => pick('latest')}>
          Latest
        </Chip>
        <Chip selected={view === 'mine'} aria-pressed={view === 'mine'} onClick={() => pick('mine')}>
          My courses
        </Chip>
        <Chip
          selected={view === 'unanswered'}
          aria-pressed={view === 'unanswered'}
          onClick={() => pick('unanswered')}
        >
          Unanswered
        </Chip>
        {myCourses.length > 0 && <span className={styles.divider} aria-hidden="true" />}
        {myCourses.map((name) => (
          <Chip
            key={name}
            selected={course === name}
            aria-pressed={course === name}
            onClick={() => {
              setView('latest')
              setCourse(course === name ? null : name)
            }}
          >
            {name}
          </Chip>
        ))}
      </ChipGroup>

      {posts.isPending && <Skeleton rows={3} height={170} />}
      {posts.isError && <Alert tone="error">{errorMessage(posts.error)}</Alert>}
      {posts.isSuccess && items.length === 0 && (
        <Panel>
          <EmptyState
            icon={MessagesSquare}
            title={filtered ? 'Nothing found' : 'No posts yet'}
            text={
              filtered
                ? 'Try another search or filter.'
                : 'Be the first: tell others which exam you are preparing for.'
            }
            action={
              !filtered && (
                <Button size="md" onClick={onWrite}>
                  Write the first post
                </Button>
              )
            }
          />
        </Panel>
      )}
      <div className={styles.list}>
        {items.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            to={ROUTES.forumPost(post.id)}
            actions={
              <ButtonLink to={ROUTES.forumPost(post.id)} size="md" variant="secondary">
                {post.is_mine ? 'Open post' : 'Reply'}
              </ButtonLink>
            }
          />
        ))}
      </div>
      {posts.hasNextPage && (
        <Button
          className={styles.more}
          variant="secondary"
          size="md"
          disabled={posts.isFetchingNextPage}
          onClick={() => posts.fetchNextPage()}
        >
          {posts.isFetchingNextPage ? 'Loading…' : 'Show older posts'}
        </Button>
      )}
    </>
  )
}
