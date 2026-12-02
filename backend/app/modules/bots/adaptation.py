"""Five personal study-partner candidates adapted to each real student.

The regular matching score (app.modules.matching.service.score: 60 for shared courses, 30 for
shared days, 10 for a compatible format) is never written anywhere. Instead, for each candidate
type this module picks *how much to share* with the student so that the real formula lands in
the type's target range, then builds a profile with exactly that overlap.

Candidates belong to one student (users.bot_owner_id): another student never sees them, so
adapting to one student can't change anybody else's matches.
"""

from collections.abc import Sequence
from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.bots import repository
from app.modules.bots.personas import (
    BOT_EMAIL_DOMAIN,
    CANDIDATE_TYPES,
    FILLER_COURSES,
    CandidateType,
    Persona,
)
from app.modules.matching.service import score
from app.modules.profiles import service as profiles
from app.modules.profiles.models import Profile
from app.modules.profiles.schemas import (
    DAY_ORDER,
    WEEK_ORDER,
    ProfileUpdate,
    StudyDay,
    StudyFormat,
    StudyTime,
    course_slug,
)
from app.modules.users.models import User

NO_PASSWORD = "!"
TYPE_BY_SLOT = {candidate.slot: candidate for candidate in CANDIDATE_TYPES}


@dataclass(frozen=True)
class Fit:
    """How much a candidate shares with the student, and what the regular formula makes of it."""

    shared_courses: int
    shared_days: int
    compatible: bool
    score: int


@dataclass(frozen=True)
class Student:
    """The parts of the real student's profile that candidates adapt to."""

    courses: tuple[str, ...]
    days: tuple[StudyDay, ...]
    study_format: StudyFormat
    times: tuple[StudyTime, ...]
    major: str
    year: int


def _fit(student: Student, courses: int, days: int, compatible: bool) -> Fit:
    value = score(len(student.courses), courses, len(student.days), days, compatible)
    return Fit(courses, days, compatible, value)


def _options(student: Student) -> list[Fit]:
    """Every overlap a candidate with at least one shared course can have."""
    free_days = 7 - len(student.days)
    compat_values = (True,) if student.study_format == "either" else (True, False)
    return [
        _fit(student, courses, days, compatible)
        for courses in range(1, len(student.courses) + 1)
        for days in range(0, len(student.days) + 1)
        # A profile needs at least one day; with no free day left, some must be shared.
        if days > 0 or free_days > 0
        for compatible in compat_values
    ]


def _penalty(slot: int, fit: Fit, student: Student) -> int:
    """How far a fit is from the description of its type (0 = exactly as described).

    Type 2: several (not all) courses, part of the days. Type 3: some courses, part of the
    days, ideally another format. Type 4: one course and few common days.
    """
    all_courses = len(student.courses)
    all_days = len(student.days)
    partial_days = 0 < fit.shared_days < all_days
    penalty = 0
    if slot in (2, 3):
        penalty += fit.shared_courses == all_courses and all_courses > 1
        penalty += not partial_days and all_days > 1
    if slot == 3:
        penalty += fit.compatible and student.study_format != "either"
        penalty += fit.shared_courses > max(1, all_courses // 2)
    if slot == 4:
        penalty += fit.shared_courses > 1
        penalty += fit.shared_days > 1
    return int(penalty)


def choose_fits(student: Student) -> dict[int, Fit]:
    """The overlap for every candidate type, scores strictly decreasing when the formula allows.

    When a target range can't be reached (e.g. a student with one course: any shared course is
    already worth 60), the closest reachable score below the previous type is used, and if
    there is none, the lowest one; the formula itself is never bent.
    """
    options = _options(student)
    best = _fit(student, len(student.courses), len(student.days), True)
    fits = {1: best}
    previous = best.score
    for candidate in CANDIDATE_TYPES[1:]:
        if candidate.score_range is None:
            continue
        low, high = candidate.score_range
        middle = (low + high) / 2
        allowed = [
            fit
            for fit in options
            if fit.score < previous and (candidate.slot != 2 or fit.compatible)
        ]
        in_range = [fit for fit in allowed if low <= fit.score <= high]
        if in_range:
            chosen = min(
                in_range,
                key=lambda f: (_penalty(candidate.slot, f, student), abs(f.score - middle)),
            )
        elif allowed:
            chosen = min(
                allowed,
                key=lambda f: (
                    min(abs(f.score - low), abs(f.score - high)),
                    _penalty(candidate.slot, f, student),
                ),
            )
        else:
            chosen = min(options, key=lambda f: (f.score, _penalty(candidate.slot, f, student)))
        fits[candidate.slot] = chosen
        previous = chosen.score
    no_format_match = student.study_format != "either"
    fits[5] = _fit(student, 0, 0, not no_format_match)
    return fits


def _rotate[T](items: Sequence[T], start: int) -> list[T]:
    if not items:
        return []
    start %= len(items)
    return [*items[start:], *items[:start]]


def _fillers(student: Student, offset: int, count: int) -> list[str]:
    taken = {course_slug(course) for course in student.courses}
    free = [course for course in FILLER_COURSES if course_slug(course) not in taken]
    return _rotate(free, offset)[:count]


def _format_for(slot: int, student: Student, compatible: bool) -> StudyFormat:
    if not compatible:
        return "in_person" if student.study_format == "online" else "online"
    if student.study_format == "either":
        return ("either", "online", "in_person", "either", "in_person")[slot - 1]
    if slot <= 2:
        return student.study_format
    return "either"


def _times_for(slot: int, student: Student) -> list[StudyTime]:
    own = list(student.times)
    if slot == 1:
        return own or ["evening"]
    if slot == 2:
        return own[:1] or ["afternoon"]
    others = [time for time in DAY_ORDER if time not in own] or list(DAY_ORDER)
    return [others[(slot - 3) % len(others)]]


def plan_profile(
    candidate: CandidateType, student: Student, fit: Fit, owner_id: int
) -> ProfileUpdate:
    """The profile of one candidate: exactly `fit` in common with the student."""
    slot = candidate.slot
    shared_courses = _rotate(student.courses, slot - 1)[: fit.shared_courses]
    extra_courses = _fillers(student, owner_id + slot * 2, 3 if fit.shared_courses == 0 else 1)
    free_days = [day for day in WEEK_ORDER if day not in student.days]
    shared_days = _rotate(student.days, slot - 1)[: fit.shared_days]
    extra_days = 0 if slot == 1 else (3 if fit.shared_days == 0 else 1)
    days = set(shared_days) | set(_rotate(free_days, owner_id + slot)[:extra_days])
    return ProfileUpdate(
        full_name=candidate.names[owner_id % len(candidate.names)],
        university="KBTU",
        year_of_study=min(5, max(1, student.year + candidate.year_offset)),
        major=candidate.major or student.major,
        courses=[*shared_courses, *extra_courses],
        study_format=_format_for(slot, student, fit.compatible),
        study_days=[day for day in WEEK_ORDER if day in days],
        study_times=_times_for(slot, student),
        about=candidate.about,
        study_style=candidate.style,
    )


def student_of(profile: Profile) -> Student:
    return Student(
        courses=tuple(course.name for course in profile.courses),
        days=tuple(day for day in WEEK_ORDER if day in profile.study_days),
        study_format=profile.study_format,  # type: ignore[arg-type]
        times=tuple(time for time in DAY_ORDER if time in (profile.study_times or [])),
        major=profile.major,
        year=profile.year_of_study,
    )


def persona_of(user: User, profile: Profile) -> Persona:
    """How a personal candidate talks in chats, from their adapted profile."""
    candidate = TYPE_BY_SLOT[user.bot_slot or 1]
    return Persona(
        key=user.email.split("@")[0],
        full_name=profile.full_name,
        major=profile.major,
        year_of_study=profile.year_of_study,
        courses=tuple(course.name for course in profile.courses),
        study_format=profile.study_format,  # type: ignore[arg-type]
        study_days=tuple(day for day in WEEK_ORDER if day in profile.study_days),
        study_times=tuple(t for t in DAY_ORDER if t in (profile.study_times or [])),
        about=profile.about,
        style=candidate.style,
    )


def _same(profile: Profile | None, planned: ProfileUpdate) -> bool:
    if profile is None:
        return False
    current = profiles.to_read(profile, "")
    return all(
        getattr(current, field) == getattr(planned, field)
        for field in (
            "full_name",
            "year_of_study",
            "major",
            "courses",
            "study_format",
            "study_days",
            "study_times",
            "about",
            "study_style",
        )
    ) and sorted(current.courses) == sorted(planned.courses)


async def adapt_for(session: AsyncSession, owner: User) -> int:
    """Creates or updates the owner's five candidates; returns how many profiles changed.

    Running it again with an unchanged student profile changes nothing, so candidates stay
    stable across page loads and restarts. Requests, chats, groups and sessions with them are
    never touched: only their profiles follow the student's.
    """
    owner_profile = await profiles.get_profile(session, owner.id)
    if owner_profile is None:
        return 0
    student = student_of(owner_profile)
    fits = choose_fits(student)
    existing = {user.bot_slot: user for user in await repository.personal_bots(session, owner.id)}
    changed = 0
    for candidate in CANDIDATE_TYPES:
        planned = plan_profile(candidate, student, fits[candidate.slot], owner.id)
        user = existing.get(candidate.slot)
        if user is None:
            user = User(
                email=f"u{owner.id}-s{candidate.slot}@{BOT_EMAIL_DOMAIN}",
                password_hash=NO_PASSWORD,
                is_bot=True,
                bot_owner_id=owner.id,
                bot_slot=candidate.slot,
            )
            session.add(user)
            await session.flush()
        elif _same(await profiles.get_profile(session, user.id), planned):
            continue
        await profiles.upsert_profile(session, user, planned)
        changed += 1
    return changed
