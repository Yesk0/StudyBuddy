import {
  CalendarDays,
  Compass,
  House,
  Inbox,
  LogOut,
  MessageCircle,
  MessagesSquare,
  Moon,
  Sun,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router'
import { useMyProfile } from '@/entities/profile'
import { usePendingIncomingCount } from '@/entities/study-request'
import { useLogout } from '@/features/logout'
import { ROUTES } from '@/shared/config'
import { cx, useTheme } from '@/shared/lib'
import { Avatar, Badge, Logo } from '@/shared/ui'
import styles from './AppNavigation.module.css'

type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean; onPhone: boolean }

const NAV_ITEMS: NavItem[] = [
  { to: ROUTES.dashboard, label: 'Home', icon: House, end: true, onPhone: true },
  { to: ROUTES.matches, label: 'Find partners', icon: Compass, onPhone: true },
  { to: ROUTES.requests, label: 'Requests', icon: Inbox, onPhone: false },
  { to: ROUTES.chats, label: 'Chats', icon: MessageCircle, onPhone: true },
  { to: ROUTES.groups, label: 'Groups', icon: Users, onPhone: true },
  { to: ROUTES.forum, label: 'Forum', icon: MessagesSquare, onPhone: false },
  { to: ROUTES.sessions, label: 'Sessions', icon: CalendarDays, onPhone: true },
]

const PHONE_LABELS: Record<string, string> = { [ROUTES.matches]: 'Find' }

function AccountMenu() {
  const { data: profile } = useMyProfile()
  const [theme, toggleTheme] = useTheme()
  const logout = useLogout()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const name = profile?.full_name ?? 'Profile'

  // Close on outside clicks and Escape.
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={styles.account} ref={root}>
      <button
        type="button"
        className={styles.accountButton}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar name={name} size={30} />
      </button>
      {open && (
        <div className={styles.menu} role="menu">
          <div className={styles.menuHead}>
            <span className={styles.menuName}>{name}</span>
            <span className={styles.menuMeta}>{profile?.email}</span>
          </div>
          <Link
            to={ROUTES.profile}
            className={styles.menuItem}
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <UserRound size={16} aria-hidden="true" /> My profile
          </Link>
          <button type="button" className={styles.menuItem} role="menuitem" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            {theme === 'dark' ? 'Light theme' : 'Dark theme'}
          </button>
          <hr className={styles.menuDivider} />
          <button type="button" className={styles.menuItem} role="menuitem" onClick={logout}>
            <LogOut size={16} aria-hidden="true" /> Log out
          </button>
        </div>
      )}
    </div>
  )
}

/** The bar at the top of every app page, with tabs on wide screens. */
export function AppTopBar() {
  const pendingRequests = usePendingIncomingCount()
  return (
    <header className={styles.topBar}>
      <div className={styles.topInner}>
        <Link to={ROUTES.dashboard} className={styles.brand}>
          <Logo size={26} />
          <span>StudyBuddy</span>
        </Link>
        <nav className={styles.tabs} aria-label="Main">
          {NAV_ITEMS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cx(styles.tab, isActive && styles.tabActive)}
            >
              {label}
              {to === ROUTES.requests && (
                <Badge count={pendingRequests} label={`${pendingRequests} new requests`} />
              )}
            </NavLink>
          ))}
        </nav>
        <div className={styles.end}>
          {/* Phones have no room for these tabs at the bottom, so they live up here. */}
          <NavLink
            to={ROUTES.requests}
            className={({ isActive }) => cx(styles.iconLink, isActive && styles.iconActive)}
            aria-label={`Requests${pendingRequests ? `, ${pendingRequests} new` : ''}`}
          >
            <Inbox size={19} aria-hidden="true" />
            {pendingRequests > 0 && <span className={styles.dot} />}
          </NavLink>
          <NavLink
            to={ROUTES.forum}
            className={({ isActive }) => cx(styles.iconLink, isActive && styles.iconActive)}
            aria-label="Forum"
          >
            <MessagesSquare size={19} aria-hidden="true" />
          </NavLink>
          <AccountMenu />
        </div>
      </div>
    </header>
  )
}

export function MobileTabBar() {
  return (
    <nav className={styles.tabBar} aria-label="Main">
      {NAV_ITEMS.filter((item) => item.onPhone).map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => cx(styles.phoneTab, isActive && styles.phoneTabActive)}
        >
          <Icon size={20} aria-hidden="true" />
          <span>{PHONE_LABELS[to] ?? label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
