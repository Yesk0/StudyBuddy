import { useState, type FormEvent } from 'react'
import type { ForumPostDetail } from '@/entities/forum-post'
import { errorMessage } from '@/shared/api'
import { Button, Chip, ChipGroup, TextArea, TextField } from '@/shared/ui'
import { useSavePost } from '../model/useSavePost'
import styles from './PostForm.module.css'

type PostFormProps = {
  myCourses: string[]
  /** The post being edited; a new one is written without it. */
  post?: ForumPostDetail
  /** Title typed in the quick composer before the form opened. */
  initialTitle?: string
  onSaved: (post: ForumPostDetail) => void
  onCancel: () => void
}

type Errors = { title?: string; body?: string }

export function PostForm({ myCourses, post, initialTitle = '', onSaved, onCancel }: PostFormProps) {
  const [title, setTitle] = useState(post?.title ?? initialTitle)
  const [body, setBody] = useState(post?.body ?? '')
  const [course, setCourse] = useState<string | null>(
    post ? post.course : (myCourses[0] ?? null),
  )
  const [errors, setErrors] = useState<Errors>({})
  const save = useSavePost(post?.id)
  // A post can keep a course the author no longer takes.
  const courses = course && !myCourses.includes(course) ? [...myCourses, course] : myCourses

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const next: Errors = {}
    if (title.trim().length < 3) next.title = 'Use at least 3 characters'
    if (!body.trim()) next.body = 'Say a few words about what you are looking for'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    save.mutate({ title: title.trim(), body: body.trim(), course }, { onSuccess: onSaved })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <h2 className={styles.heading}>{post ? 'Edit post' : 'New post'}</h2>
      <TextField
        title="Title"
        placeholder="e.g. Looking for someone to prepare for the Database midterm"
        maxLength={120}
        value={title}
        error={errors.title}
        onChange={(value) => {
          setTitle(value)
          setErrors((current) => ({ ...current, title: undefined }))
        }}
      />
      <div>
        <p className={styles.label}>Course</p>
        <ChipGroup>
          {courses.map((name) => (
            <Chip
              key={name}
              selected={course === name}
              aria-pressed={course === name}
              onClick={() => setCourse(name)}
            >
              {name}
            </Chip>
          ))}
          <Chip
            selected={course === null}
            aria-pressed={course === null}
            onClick={() => setCourse(null)}
          >
            General
          </Chip>
        </ChipGroup>
      </div>
      <TextArea
        title="Details"
        placeholder="When are you free, what do you want to cover, in person or online…"
        maxLength={4000}
        rows={5}
        value={body}
        error={errors.body}
        onChange={(value) => {
          setBody(value)
          setErrors((current) => ({ ...current, body: undefined }))
        }}
      />
      {save.isError && (
        <p className={styles.error} role="alert">
          {errorMessage(save.error)}
        </p>
      )}
      <div className={styles.actions}>
        <Button variant="ghost" size="md" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="md" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : post ? 'Save changes' : 'Publish'}
        </Button>
      </div>
    </form>
  )
}
