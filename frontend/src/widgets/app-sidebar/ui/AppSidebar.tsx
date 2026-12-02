import {
  CalendarDays,
  Compass,
  Inbox,
  LogOut,
  MessageCircle,
  MessagesSquare,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { useMyProfile } from '@/entities/profile'
import { usePendingIncomingCount } from '@/entities/study-request'
import { useLogout } from '@/features/logout'
import { ThemeToggle } from '@/features/toggle-theme'
import { ROUTES } from '@/shared/config'
import { cx } from '@/shared/lib'
import { Avatar, Badge, Logo } from '@/shared/ui'
import styles from './AppSidebar.module.css'

type NavItem = { to: string; label: string; short: string; icon: LucideIcon; end?: boolean }

const NAV_ITEMS: NavItem[] = [
  { to: ROUTES.matches, label: 'Find partners', short: 'Find', icon: Compass, end: true },
  { to: ROUTES.requests, label: 'Requests', short: 'Requests', icon: Inbox },
  { to: ROUTES.chats, label: 'Chats', short: 'Chats', icon: MessageCircle },
  { to: ROUTES.groups, label: 'Groups', short: 'Groups', icon: Users },
  { to: ROUTES.forum, label: 'Forum', short: 'Forum', icon: MessagesSquare },
  { to: ROUTES.sessions, label: 'Sessions', short: 'Sessions', icon: CalendarDays },
]

function Brand() {
  return (
    <Link to={ROUTES.matches} className={styles.brand}>
      <Logo size={36} />
      <span>StudyBuddy</span>
    </Link>
  )
}

function NavLinks({ compact }: { compact: boolean }) {
  const pendingRequests = usePendingIncomingCount()
  return (
    <>
      {NAV_ITEMS.map(({ to, label, short, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cx(compact ? styles.tab : styles.link, isActive && styles.active)
          }
        >
          <span className={styles.iconWrap}>
            <Icon size={compact ? 22 : 20} strokeWidth={2} aria-hidden="true" />
            {compact && to === ROUTES.requests && pendingRequests > 0 && (
              <span className={styles.dot} aria-label={`${pendingRequests} new requests`} />
            )}
          </span>
          <span className={styles.label}>{compact ? short : label}</span>
          {!compact && to === ROUTES.requests && (
            <Badge count={pendingRequests} label={`${pendingRequests} new requests`} />
          )}
        </NavLink>
      ))}
    </>
  )
}

function ProfileLink({ compact }: { compact: boolean }) {
  const { data: profile } = useMyProfile()
  const name = profile?.full_name ?? 'Profile'
  return (
    <NavLink
      to={ROUTES.profile}
      className={({ isActive }) =>
        cx(compact ? styles.avatarLink : styles.profile, isActive && styles.profileActive)
      }
      aria-label="My profile"
    >
      <Avatar name={name} size={compact ? 34 : 40} />
      {!compact && (
        <span className={styles.profileText}>
          <span className={styles.profileName}>{name}</span>
          <span className={styles.profileMeta}>{profile?.major ?? 'My profile'}</span>
        </span>
      )}
    </NavLink>
  )
}

/** Left column on wide screens. */
export function AppSidebar() {
  const logout = useLogout()
  return (
    <aside className={styles.sidebar}>
      <Brand />
      <nav className={styles.nav} aria-label="Main">
        <NavLinks compact={false} />
      </nav>
      <div className={styles.bottom}>
        <ThemeToggle withLabel />
        <button type="button" className={styles.logout} onClick={logout}>
          <LogOut size={18} aria-hidden="true" />
          Log out
        </button>
        <ProfileLink compact={false} />
      </div>
    </aside>
  )
}

/** Top bar and bottom tab bar on phones and tablets. */
export function MobileTopBar() {
  return (
    <header className={styles.topBar}>
      <Brand />
      <div className={styles.topActions}>
        <ThemeToggle />
        <ProfileLink compact />
      </div>
    </header>
  )
}

export function MobileTabBar() {
  return (
    <nav className={styles.tabBar} aria-label="Main">
      <NavLinks compact />
    </nav>
  )
}
