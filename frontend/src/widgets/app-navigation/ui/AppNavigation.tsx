import {
  CalendarDays,
  Compass,
  EllipsisVertical,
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
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useMyProfile, yearLabel } from '@/entities/profile'
import { usePendingIncomingCount } from '@/entities/study-request'
import { formatSessionTime, sessionCompanion, useSessions } from '@/entities/study-session'
import { useLogout } from '@/features/logout'
import { ROUTES } from '@/shared/config'
import { cx, useTheme } from '@/shared/lib'
import { Avatar, Badge, Brand } from '@/shared/ui'
import styles from './AppNavigation.module.css'

type NavItem = { to: string; label: string; short?: string; icon: LucideIcon; end?: boolean }

const HOME: NavItem = { to: ROUTES.dashboard, label: 'Home', icon: House, end: true }
const FIND: NavItem = { to: ROUTES.matches, label: 'Find partners', short: 'Find', icon: Compass }
const REQUESTS: NavItem = { to: ROUTES.requests, label: 'Requests', icon: Inbox }
const CHATS: NavItem = { to: ROUTES.chats, label: 'Chats', icon: MessageCircle }
const GROUPS: NavItem = { to: ROUTES.groups, label: 'Groups', icon: Users }
const FORUM: NavItem = { to: ROUTES.forum, label: 'Forum', icon: MessagesSquare }
const SESSIONS: NavItem = { to: ROUTES.sessions, label: 'Sessions', icon: CalendarDays }

const SIDEBAR_ITEMS = [HOME, FIND, REQUESTS, CHATS, GROUPS, FORUM, SESSIONS]
const PHONE_TABS = [FIND, REQUESTS, CHATS, GROUPS]
/** Behind "More" on phones. */
const PHONE_MORE = [HOME, FORUM, SESSIONS]

/** Closes a popover on outside clicks and Escape. */
function useDismiss(open: boolean, close: () => void) {
  const root = useRef<HTMLDivElement>(null)
  const latestClose = useRef(close)
  useEffect(() => {
    latestClose.current = close
  })
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) latestClose.current()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') latestClose.current()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return root
}

/** Profile, theme and log out; shared by the sidebar card and the phone "More" menu. */
function AccountMenuItems({ close, before }: { close: () => void; before?: ReactNode }) {
  const [theme, toggleTheme] = useTheme()
  const logout = useLogout()
  return (
    <div className={styles.menu} role="menu">
      {before}
      <Link to={ROUTES.profile} className={styles.menuItem} role="menuitem" onClick={close}>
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
  )
}

function NavCount({ item }: { item: NavItem }) {
  const pendingRequests = usePendingIncomingCount()
  if (item !== REQUESTS) return null
  return <Badge count={pendingRequests} label={`${pendingRequests} new requests`} />
}

/** The closest planned session, so the student always sees what is next. */
function NextSession() {
  const { data: sessions } = useSessions('upcoming')
  const next = sessions?.find((session) => session.status === 'accepted') ?? sessions?.[0]
  if (!next) return null
  const companion = sessionCompanion(next)
  return (
    <Link to={ROUTES.sessions} className={styles.nextSession}>
      <span className={styles.nextTitle}>
        {next.status === 'accepted' ? 'Next session' : 'Waiting for an answer'}
      </span>
      <span className={styles.nextText}>
        {next.title}
        {companion && ` with ${companion}`} · {formatSessionTime(next)}
        {next.location && ` · ${next.location}`}
      </span>
    </Link>
  )
}

function ProfileCard() {
  const { data: profile } = useMyProfile()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const root = useDismiss(open, close)
  const name = profile?.full_name ?? 'Your profile'
  return (
    <div className={styles.profileWrap} ref={root}>
      {open && <AccountMenuItems close={close} />}
      <button
        type="button"
        className={styles.profileCard}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar name={name} size={38} self />
        <span className={styles.profileText}>
          <span className={styles.profileName}>{name}</span>
          {profile && (
            <span className={styles.profileMeta}>
              {profile.major} · {yearLabel(profile.year_of_study)}
            </span>
          )}
        </span>
      </button>
    </div>
  )
}

/** Desktop navigation: brand, sections, the next session and the student's own card. */
export function AppSidebar() {
  return (
    <aside className={styles.sidebar}>
      <Link to={ROUTES.dashboard} className={styles.brand} aria-label="StudyBuddy home">
        <Brand />
      </Link>
      <nav className={styles.nav} aria-label="Main">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => cx(styles.navItem, isActive && styles.navActive)}
            >
              <Icon size={19} aria-hidden="true" />
              <span className={styles.navLabel}>{item.label}</span>
              <NavCount item={item} />
            </NavLink>
          )
        })}
      </nav>
      <div className={styles.sidebarEnd}>
        <NextSession />
        <ProfileCard />
      </div>
    </aside>
  )
}

/** Phone header: brand and the account avatar. */
export function AppTopBar() {
  const { data: profile } = useMyProfile()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const root = useDismiss(open, close)
  const name = profile?.full_name ?? 'Profile'
  return (
    <header className={styles.topBar}>
      <Link to={ROUTES.dashboard} className={styles.brand} aria-label="StudyBuddy home">
        <Brand size={30} />
      </Link>
      <div className={styles.topAccount} ref={root}>
        <button
          type="button"
          className={styles.avatarButton}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Account menu"
          onClick={() => setOpen((value) => !value)}
        >
          <Avatar name={name} size={34} self />
        </button>
        {open && (
          <AccountMenuItems
            close={close}
            before={
              <div className={styles.menuHead}>
                <span className={styles.menuName}>{name}</span>
                <span className={styles.menuMeta}>{profile?.email}</span>
              </div>
            }
          />
        )}
      </div>
    </header>
  )
}

export function MobileTabBar() {
  const pendingRequests = usePendingIncomingCount()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const root = useDismiss(open, close)
  const moreActive = PHONE_MORE.some((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
  )

  return (
    <nav className={styles.tabBar} aria-label="Main">
      {PHONE_TABS.map(({ to, label, short, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => cx(styles.phoneTab, isActive && styles.phoneTabActive)}
          aria-label={to === ROUTES.requests && pendingRequests ? `${label}, ${pendingRequests} new` : undefined}
        >
          <span className={styles.phoneIcon}>
            <Icon size={20} aria-hidden="true" />
            {to === ROUTES.requests && pendingRequests > 0 && <span className={styles.dot} />}
          </span>
          <span>{short ?? label}</span>
        </NavLink>
      ))}
      <div className={styles.moreWrap} ref={root}>
        {open && (
          <AccountMenuItems
            close={close}
            before={
              <>
                {PHONE_MORE.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    role="menuitem"
                    className={styles.menuItem}
                    onClick={close}
                  >
                    <Icon size={16} aria-hidden="true" /> {label}
                  </NavLink>
                ))}
                <hr className={styles.menuDivider} />
              </>
            }
          />
        )}
        <button
          type="button"
          className={cx(styles.phoneTab, (open || moreActive) && styles.phoneTabActive)}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span className={styles.phoneIcon}>
            <EllipsisVertical size={20} aria-hidden="true" />
          </span>
          <span>More</span>
        </button>
      </div>
    </nav>
  )
}
