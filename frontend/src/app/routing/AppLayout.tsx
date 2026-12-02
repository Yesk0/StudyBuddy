import { Outlet } from 'react-router'
import { AppSidebar, AppTopBar, MobileTabBar } from '@/widgets/app-navigation'
import { SessionReminder } from '@/widgets/session-reminder'
import styles from './AppLayout.module.css'

export function AppLayout() {
  return (
    <div className={styles.shell}>
      <AppSidebar />
      <div className={styles.column}>
        <AppTopBar />
        <main className={styles.main}>
          <SessionReminder />
          <Outlet />
        </main>
      </div>
      <MobileTabBar />
    </div>
  )
}
