import { ArrowRight, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { GroupCard, GroupSeats, useGroups, type Group } from '@/entities/group'
import { JoinGroupPanel } from '@/features/join-group'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config'
import { Alert, ButtonLink, Chip, ChipGroup, EmptyState, Panel, Skeleton } from '@/shared/ui'
import styles from './GroupList.module.css'

/** Dark banner for a group the student is in: the way back to its chat. */
function MyGroupBanner({ group }: { group: Group }) {
  return (
    <article className={styles.banner}>
      <div className={styles.bannerText}>
        <p className={styles.eyebrow}>{group.is_owner ? 'Your group · organiser' : 'Your group'}</p>
        <h2 className={styles.bannerTitle}>
          {group.course} · {group.name}
        </h2>
        <p className={styles.bannerMeta}>
          {group.member_count} of {group.max_members} members
          {group.member_count < group.max_members && ' · still looking for classmates'}
        </p>
      </div>
      <GroupSeats group={group} dark />
      <Link to={ROUTES.group(group.id)} className={styles.bannerAction}>
        Open group chat
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </article>
  )
}

export function MyGroups() {
  const { data: groups, isPending, isError, error } = useGroups('mine')
  if (isPending) return <Skeleton rows={1} height={126} />
  if (isError) return <Alert tone="error">{errorMessage(error)}</Alert>
  if (groups.length === 0) return null
  return (
    <section className={styles.mine} aria-label="My groups">
      {groups.map((group) => (
        <MyGroupBanner key={group.id} group={group} />
      ))}
    </section>
  )
}

/** Suggests starting a group for a course nobody has a group for. */
function StartGroupCard({ course }: { course: string }) {
  return (
    <article className={styles.start}>
      <h3 className={styles.startTitle}>No group for {course} yet</h3>
      <p className={styles.startText}>
        Start one on your own. Classmates who take {course} can ask to join later.
      </p>
      <ButtonLink to={ROUTES.newGroup(course)} variant="secondary">
        Start a group
      </ButtonLink>
    </article>
  )
}

/** Open groups for the viewer's courses, best fit first. */
export function DiscoverGroups({ myCourses }: { myCourses: string[] }) {
  const [course, setCourse] = useState<string | null>(null)
  const [freeOnly, setFreeOnly] = useState(false)
  const { data: groups, isPending, isError, error } = useGroups('discover', course)
  const { data: mine } = useGroups('mine')

  const shown = groups?.filter((group) => !freeOnly || group.member_count < group.max_members)
  const covered = new Set([...(groups ?? []), ...(mine ?? [])].map((group) => group.course))
  const uncovered = (course ? [course] : myCourses).filter((name) => !covered.has(name))

  return (
    <section>
      <div className={styles.head}>
        <h2 className={styles.title}>Open groups for your courses</h2>
        <ChipGroup aria-label="Filter groups">
          <Chip selected={!freeOnly} aria-pressed={!freeOnly} onClick={() => setFreeOnly(false)}>
            All
          </Chip>
          <Chip selected={freeOnly} aria-pressed={freeOnly} onClick={() => setFreeOnly(true)}>
            Has free spots
          </Chip>
        </ChipGroup>
      </div>
      {myCourses.length > 1 && (
        <ChipGroup className={styles.filters} aria-label="Filter by course">
          <Chip
            selected={course === null}
            aria-pressed={course === null}
            onClick={() => setCourse(null)}
          >
            All my courses
          </Chip>
          {myCourses.map((name) => (
            <Chip
              key={name}
              selected={course === name}
              aria-pressed={course === name}
              onClick={() => setCourse(name)}
            >
              {name}
            </Chip>
          ))}
        </ChipGroup>
      )}
      {isPending && (
        <div className={styles.grid}>
          <Skeleton rows={1} height={260} />
          <Skeleton rows={1} height={260} />
        </div>
      )}
      {isError && <Alert tone="error">{errorMessage(error)}</Alert>}
      {shown && shown.length === 0 && uncovered.length === 0 && (
        <Panel>
          <EmptyState
            icon={Users}
            title={freeOnly ? 'No group has a free spot' : 'No open groups'}
            text="Start your own group: classmates ask to join later, and the size limit only applies as they join."
            action={<ButtonLink to={ROUTES.newGroup(course)}>Create a group</ButtonLink>}
          />
        </Panel>
      )}
      {shown && (shown.length > 0 || uncovered.length > 0) && (
        <div className={styles.grid}>
          {shown.map((group) => (
            <GroupCard
              key={group.id}
              group={group}
              to={ROUTES.group(group.id)}
              footer={
                group.is_member ? (
                  <ButtonLink to={ROUTES.group(group.id)} size="lg" className={styles.wide}>
                    Open group
                  </ButtonLink>
                ) : (
                  <JoinGroupPanel group={group} />
                )
              }
            />
          ))}
          {uncovered.slice(0, 3).map((name) => (
            <StartGroupCard key={name} course={name} />
          ))}
        </div>
      )}
    </section>
  )
}
