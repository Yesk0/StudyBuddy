import { ArrowRight } from 'lucide-react'
import { useState, type FormEvent, type KeyboardEvent } from 'react'
import type { Thread } from '@/entities/connection'
import { errorMessage } from '@/shared/api'
import { useSendMessage } from '../model/useSendMessage'
import styles from './MessageComposer.module.css'

const MAX_LENGTH = 2000

export function MessageComposer({ thread }: { thread: Thread }) {
  const [body, setBody] = useState('')
  const send = useSendMessage(thread)

  const submit = () => {
    const text = body.trim()
    if (!text || send.isPending) return
    setBody('')
    // Clear right away; put the text back if sending fails.
    send.mutate(text, { onError: () => setBody(text) })
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    submit()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className={styles.composer}>
        <div className={styles.field}>
          <textarea
            className={styles.input}
            aria-label="Message"
            placeholder="Write a message…"
            rows={Math.min(5, body.split('\n').length)}
            maxLength={MAX_LENGTH}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
        <button
          type="submit"
          className={styles.send}
          aria-label="Send"
          disabled={!body.trim() || send.isPending}
        >
          <ArrowRight size={19} aria-hidden="true" />
        </button>
      </div>
      {send.isError && (
        <p className={styles.error} role="alert">
          {errorMessage(send.error)}
        </p>
      )}
    </form>
  )
}
