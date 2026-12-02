import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { PostCard, useForumPost } from '@/entities/forum-post'
import { useMyProfile } from '@/entities/profile'
import { CommentForm } from '@/features/add-forum-comment'
import { DeleteCommentButton, DeletePostButton } from '@/features/delete-forum-entry'
import { SendRequestForm } from '@/features/send-study-request'
import { PostForm } from '@/features/write-forum-post'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config'
import { formatShortTimestamp } from '@/shared/lib'
import {
  Alert,
  Avatar,
  BotBadge,
  Button,
  ButtonLink,
  PageLoader,
  Panel,
  SectionLabel,
} from '@/shared/ui'
import styles from './ForumPostView.module.css'

export function ForumPostView({ postId }: { postId: number }) {
  const navigate = useNavigate()
  const { data: post, isPending, isError, error } = useForumPost(postId)
  const [requesting, setRequesting] = useState(false)
  const [requestSent, setRequestSent] = useState(false)
  const [editing, setEditing] = useState(false)
  const { data: profile } = useMyProfile()

  if (isPending) return <PageLoader />
  if (isError) return <Alert tone="error">{errorMessage(error)}</Alert>

  return (
    <div className={styles.view}>
      {editing ? (
        <PostForm
          myCourses={profile?.courses ?? []}
          post={post}
          onSaved={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <PostCard
          post={post}
          actions={
            post.is_mine && (
              <span className={styles.ownActions}>
                <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
                  <Pencil size={14} aria-hidden="true" />
                  Edit
                </Button>
                <DeletePostButton postId={post.id} onDeleted={() => navigate(ROUTES.forum)} />
              </span>
            )
          }
        />
      )}

      {!post.is_mine && (
        <Panel className={styles.reach}>
          <p className={styles.reachText}>
            Want to study with {post.author.full_name}? Send a study request, or start a group others
            can join.
          </p>
          <div className={styles.reachActions}>
            {requestSent ? (
              <span className={styles.sent}>Request sent ✓</span>
            ) : (
              !requesting && (
                <Button size="sm" onClick={() => setRequesting(true)}>
                  Send study request
                </Button>
              )
            )}
            <ButtonLink to={ROUTES.newGroup(post.course)} size="sm" variant="secondary">
              Start a study group
            </ButtonLink>
          </div>
          {requesting && (
            <SendRequestForm
              receiverId={post.author.user_id}
              courses={post.course ? [post.course] : []}
              onClose={() => setRequesting(false)}
              onSent={() => setRequestSent(true)}
            />
          )}
        </Panel>
      )}

      <section>
        <SectionLabel>Comments · {post.comments.length}</SectionLabel>
        {post.comments.length === 0 && (
          <p className={styles.noComments}>No comments yet. Start the conversation below.</p>
        )}
        <ul className={styles.comments}>
          {post.comments.map((comment) => (
            <li key={comment.id} className={styles.comment}>
              <Avatar name={comment.author.full_name} size={34} bot={comment.author.is_bot} />
              <div className={styles.commentMain}>
                <div className={styles.commentHead}>
                  <span className={styles.commentAuthor}>
                    {comment.author.full_name}
                    {comment.is_mine && <span className={styles.you}> (you)</span>}
                  </span>
                  {comment.author.is_bot && <BotBadge />}
                  <time className={styles.commentTime} dateTime={comment.created_at}>
                    {formatShortTimestamp(comment.created_at)}
                  </time>
                  {comment.is_mine && <DeleteCommentButton commentId={comment.id} postId={post.id} />}
                </div>
                <p className={styles.commentBody}>{comment.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <Panel className={styles.newComment}>
          <CommentForm postId={post.id} />
        </Panel>
      </section>
    </div>
  )
}
