import {
  ArrowRight,
  CalendarDays,
  Check,
  Compass,
  Inbox,
  MessageCircle,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useConnections } from '@/entities/connection'
import { useGroups } from '@/entities/group'
import { useMatches } from '@/entities/match'
import {
  STUDY_DAY_OPTIONS,
  studyFormatLabel,
  studyTimesLabel,
  useMyProfile,
  yearLabel,
  type Profile,
} from '@/entities/profile'
import { useRequests } from '@/entities/study-request'
import {
  formatSessionTime,
  sessionCompanion,
  useSessions,
  type StudySessionListItem,
} from '@/entities/study-session'
import { InviteButton } from '@/features/invite-classmates'
import { ROUTES } from '@/shared/config'
import { cx, formatShortTimestamp } from '@/shared/lib'
import {
  Avatar,
  ButtonLink,
  CardHeader,
  EmptyState,
  Panel,
  Skeleton,
  Tag,
  TagList,
} from '@/shared/ui'
import styles from './Dashboard.module.css'

const LIST_SIZE = 3

function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={styles.more}>
      {children}
      <ArrowRight size={14} aria-hidden="true" />
    </Link>
  )
}

type Step = { label: string; done: boolean; to: string; action: string }

/** First steps, all derived from the student's own data. Hidden once everything is done. */
function GettingStarted({ steps }: { steps: Step[] }) {
  const done = steps.filter((step) => step.done).length
  if (done === steps.length) return null
  return (
    <Panel className={styles.card}>
      <CardHeader
        title="Getting started"
        action={
          <span className={styles.progressText}>
            {done} of {steps.length}
          </span>
        }
      />
      <div
        className={styles.progress}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={done}
      >
        <span style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ul className={styles.steps}>
        {steps.map((step) => (
          <li key={step.label} className={cx(styles.step, step.done && styles.stepDone)}>
            <span className={styles.check} aria-hidden="true">
              {step.done && <Check size={12} strokeWidth={3} />}
            </span>
            <span className={styles.stepLabel}>{step.label}</span>
            {!step.done && (
              <ButtonLink to={step.to} size="sm" variant="secondary">
                {step.action}
              </ButtonLink>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function SessionRow({ session }: { session: StudySessionListItem }) {
  const start = new Date(session.starts_at)
  const companion = sessionCompanion(session)
  return (
    <li>
      <Link to={ROUTES.sessions} className={styles.row}>
        <span className={styles.date} aria-hidden="true">
          <span>{start.toLocaleDateString('en-GB', { month: 'short' })}</span>
          <strong>{start.getDate()}</strong>
        </span>
        <span className={styles.rowMain}>
          <span className={styles.rowTitle}>{session.title}</span>
          <span className={styles.rowMeta}>
            {formatSessionTime(session)} · {companion ? `with ${companion}` : 'Personal'}
          </span>
        </span>
        {session.status === 'proposed' && <Tag tone="warning">Waiting</Tag>}
      </Link>
    </li>
  )
}

function UpNext() {
  const { data: sessions, isPending } = useSessions('upcoming')
  return (
    <Panel className={styles.card}>
      <CardHeader title="Up next" action={<MoreLink to={ROUTES.sessions}>All sessions</MoreLink>} />
      {isPending && <Skeleton rows={2} height={52} />}
      {sessions && sessions.length === 0 && (
        <EmptyState
          compact
          icon={CalendarDays}
          title="Nothing planned yet"
          text="Block time for revision, even if you study alone."
          action={
            <ButtonLink to={`${ROUTES.sessions}?plan=1`} size="sm">
              Plan a personal session
            </ButtonLink>
          }
        />
      )}
      {sessions && sessions.length > 0 && (
        <ul className={styles.rows}>
          {sessions.slice(0, 4).map((session) => (
            <SessionRow key={session.id} session={session} />
          ))}
        </ul>
      )}
    </Panel>
  )
}

function SuggestedPartners() {
  const { data: matches, isPending } = useMatches(null)
  const fresh = matches?.filter((match) => match.status === 'none') ?? []
  return (
    <Panel className={styles.card}>
      <CardHeader
        title="Suggested partners"
        action={<MoreLink to={ROUTES.matches}>See all</MoreLink>}
      />
      {isPending && <Skeleton rows={3} height={48} />}
      {matches && fresh.length === 0 && (
        <EmptyState
          compact
          icon={Compass}
          title={matches.length === 0 ? 'No classmates here yet' : 'You have reached everyone'}
          text={
            matches.length === 0
              ? 'Nobody else has added your courses so far. Invite classmates or add more courses.'
              : 'You already contacted every student who shares your courses.'
          }
          action={
            <>
              <InviteButton />
              <ButtonLink to={ROUTES.profileEdit} size="md" variant="ghost">
                Edit courses
              </ButtonLink>
            </>
          }
        />
      )}
      {fresh.length > 0 && (
        <ul className={styles.rows}>
          {fresh.slice(0, LIST_SIZE).map((match) => (
            <li key={match.user_id}>
              <Link to={ROUTES.matches} className={styles.row}>
                <Avatar name={match.full_name} size={34} />
                <span className={styles.rowMain}>
                  <span className={styles.rowTitle}>
                    {match.full_name}
                  </span>
                  <span className={styles.rowMeta}>{match.shared_courses.join(', ')}</span>
                </span>
                <span className={cx(styles.score, match.score >= 80 && styles.scoreStrong)}>
                  {match.score}%
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function ProfileSummaryCard({ profile }: { profile: Profile }) {
  return (
    <Panel className={styles.card}>
      <div className={styles.me}>
        <Avatar name={profile.full_name} size={44} self />
        <div className={styles.rowMain}>
          <span className={styles.meName}>{profile.full_name}</span>
          <span className={styles.rowMeta}>
            {yearLabel(profile.year_of_study)} · {profile.major}
          </span>
        </div>
      </div>
      <p className={styles.label}>Courses</p>
      <TagList>
        {profile.courses.map((course) => (
          <Tag key={course} tone="selected">
            {course}
          </Tag>
        ))}
      </TagList>
      <p className={styles.label}>Available</p>
      <div className={styles.week}>
        {STUDY_DAY_OPTIONS.map(({ value, label }) => (
          <span
            key={value}
            className={cx(styles.day, profile.study_days.includes(value) && styles.dayOn)}
          >
            {label.slice(0, 2)}
          </span>
        ))}
      </div>
      <p className={styles.formatLine}>
        {studyTimesLabel(profile.study_times ?? [])} · prefers{' '}
        {studyFormatLabel(profile.study_format).toLowerCase()}
      </p>
      <ButtonLink to={ROUTES.profileEdit} size="sm" variant="secondary" className={styles.wide}>
        Edit profile
      </ButtonLink>
    </Panel>
  )
}

function Requests() {
  const { data: requests, isPending } = useRequests('incoming')
  const pending = requests?.filter((request) => request.status === 'pending') ?? []
  return (
    <Panel className={styles.card}>
      <CardHeader title="Requests" action={<MoreLink to={ROUTES.requests}>Open</MoreLink>} />
      {isPending && <Skeleton rows={1} height={44} />}
      {requests && pending.length === 0 && (
        <p className={styles.quiet}>
          <Inbox size={15} aria-hidden="true" /> No requests waiting for you.
        </p>
      )}
      {pending.length > 0 && (
        <ul className={styles.rows}>
          {pending.slice(0, LIST_SIZE).map((request) => (
            <li key={request.id}>
              <Link to={ROUTES.requests} className={styles.row}>
                <Avatar name={request.sender.full_name} size={30} />
                <span className={styles.rowMain}>
                  <span className={styles.rowTitle}>{request.sender.full_name}</span>
                  <span className={styles.rowMeta}>{request.course ?? 'Study request'}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function MyGroups() {
  const { data: groups, isPending } = useGroups('mine')
  return (
    <Panel className={styles.card}>
      <CardHeader title="My groups" action={<MoreLink to={ROUTES.groups}>Browse</MoreLink>} />
      {isPending && <Skeleton rows={1} height={44} />}
      {groups && groups.length === 0 && (
        <p className={styles.quiet}>
          <Users size={15} aria-hidden="true" /> You are not in a group yet.{' '}
          <Link to={ROUTES.newGroup()}>Create one</Link>
        </p>
      )}
      {groups && groups.length > 0 && (
        <ul className={styles.rows}>
          {groups.slice(0, LIST_SIZE).map((group) => (
            <li key={group.id}>
              <Link to={ROUTES.group(group.id)} className={styles.row}>
                <span className={styles.groupIcon} aria-hidden="true">
                  <Users size={15} />
                </span>
                <span className={styles.rowMain}>
                  <span className={styles.rowTitle}>{group.name}</span>
                  <span className={styles.rowMeta}>
                    {group.course} · {group.member_count}/{group.max_members} members
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function RecentChats() {
  const { data: connections, isPending } = useConnections()
  return (
    <Panel className={styles.card}>
      <CardHeader title="Recent chats" action={<MoreLink to={ROUTES.chats}>Open</MoreLink>} />
      {isPending && <Skeleton rows={1} height={44} />}
      {connections && connections.length === 0 && (
        <p className={styles.quiet}>
          <MessageCircle size={15} aria-hidden="true" /> Chats open when a request is accepted.
        </p>
      )}
      {connections && connections.length > 0 && (
        <ul className={styles.rows}>
          {connections.slice(0, LIST_SIZE).map((connection) => (
            <li key={connection.id}>
              <Link to={ROUTES.chat(connection.id)} className={styles.row}>
                <Avatar
                  name={connection.partner.full_name}
                  size={30}
                />
                <span className={styles.rowMain}>
                  <span className={styles.rowTitle}>{connection.partner.full_name}</span>
                  <span className={styles.rowMeta}>
                    {connection.last_message?.body || 'No messages yet'}
                  </span>
                </span>
                <span className={styles.time}>
                  {formatShortTimestamp(
                    connection.last_message?.created_at ?? connection.created_at,
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

export function Dashboard() {
  const { data: profile } = useMyProfile()
  const connections = useConnections()
  const groups = useGroups('mine')
  const sessions = useSessions('upcoming')

  const steps: Step[] = [
    { label: 'Confirm your university email', done: true, to: ROUTES.profile, action: '' },
    { label: 'Fill in your study profile', done: Boolean(profile), to: ROUTES.profileEdit, action: 'Edit' },
    {
      label: 'Connect with a study partner',
      done: (connections.data?.length ?? 0) > 0,
      to: ROUTES.matches,
      action: 'Find partners',
    },
    {
      label: 'Join or create a study group',
      done: (groups.data?.length ?? 0) > 0,
      to: ROUTES.groups,
      action: 'Browse groups',
    },
    {
      label: 'Plan a study session',
      done: (sessions.data?.length ?? 0) > 0,
      to: `${ROUTES.sessions}?plan=1`,
      action: 'Plan',
    },
  ]
  const loaded = connections.isSuccess && groups.isSuccess && sessions.isSuccess

  return (
    <div className={styles.grid}>
      <div className={styles.main}>
        {loaded && <GettingStarted steps={steps} />}
        <UpNext />
        <SuggestedPartners />
      </div>
      <aside className={styles.side}>
        {profile && <ProfileSummaryCard profile={profile} />}
        <Requests />
        <MyGroups />
        <RecentChats />
      </aside>
    </div>
  )
}
