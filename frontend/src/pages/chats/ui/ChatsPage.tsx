import { MessageCircle } from 'lucide-react'
import { useParams } from 'react-router'
import { useConnections } from '@/entities/connection'
import { cx } from '@/shared/lib'
import { EmptyState } from '@/shared/ui'
import { ChatList } from '@/widgets/chat-list'
import { ChatWindow } from '@/widgets/chat-window'
import styles from './ChatsPage.module.css'

export function ChatsPage() {
  const { connectionId } = useParams()
  const activeId = connectionId ? Number(connectionId) : null
  const { data: connections } = useConnections()

  return (
    <section
      className={cx(styles.layout, activeId ? styles.withChat : styles.withoutChat)}
      data-fill-height
    >
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHead}>
          <h1 className={styles.sidebarTitle}>Chats</h1>
          {connections && connections.length > 0 && (
            <span className={styles.count}>
              {connections.length} {connections.length === 1 ? 'partner' : 'partners'}
            </span>
          )}
        </div>
        <ChatList />
      </aside>
      <div className={styles.content}>
        {activeId ? (
          <ChatWindow key={activeId} connectionId={activeId} />
        ) : (
          <div className={styles.placeholder}>
            <EmptyState
              icon={MessageCircle}
              title="Pick a chat"
              text="Choose a study partner on the left to continue the conversation."
            />
          </div>
        )}
      </div>
    </section>
  )
}
