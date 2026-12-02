import { Outlet } from 'react-router'
import { AppSidebar, MobileTabBar, MobileTopBar } from '@/widgets/app-sidebar'
import { SessionReminder } from '@/widgets/session-reminder'
import styles from './AppLayout.module.css'

export function AppLayout() {
  return (
    <div className={styles.shell}>
      <div className={styles.sidebar}>
        <AppSidebar />
      </div>
      <div className={styles.column}>
        <div className={styles.mobileOnly}>
          <MobileTopBar />
        </div>
        <main className={styles.main}>
          <SessionReminder />
          <Outlet />
        </main>
        <div className={styles.mobileOnly}>
          <MobileTabBar />
        </div>
      </div>
    </div>
  )
}
