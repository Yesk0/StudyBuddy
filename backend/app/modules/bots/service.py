"""Virtual students: kept in sync with personas.py, then a loop answers what students send.

Every action goes through the regular services, so they obey the same rules as people and
their answers reach the browser through the same realtime events.
"""

import asyncio
import logging
from collections.abc import Awaitable
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import cast
from zoneinfo import ZoneInfo

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.exceptions import AppError, NotFoundError
from app.core import hooks
from app.core.config import settings
from app.core.database import SessionFactory
from app.core.time import as_utc, utcnow
from app.modules.bots import adaptation, replies, repository
from app.modules.bots.personas import GROUPS, PERSONAS, POSTS, Persona
from app.modules.chat import service as chat
from app.modules.chat.models import Connection
from app.modules.forum import service as forum
from app.modules.forum.schemas import PostCreate
from app.modules.groups import invites, membership
from app.modules.groups import service as groups
from app.modules.groups.models import GroupInvite
from app.modules.groups.schemas import GroupCreate
from app.modules.profiles import service as profiles
from app.modules.profiles.schemas import WEEK_ORDER, ProfileUpdate, StudyDay
from app.modules.study_requests import service as study_requests
from app.modules.study_requests.schemas import StudyRequestCreate
from app.modules.study_sessions import service as study_sessions
from app.modules.study_sessions.models import StudySession
from app.modules.users.models import User

logger = logging.getLogger(__name__)

# Bots wait a little before answering, so it feels like a person replied.
REPLY_DELAY = timedelta(seconds=2)
# A new student gets an invitation from a bot shortly after filling in the profile.
INVITE_DELAY = timedelta(seconds=10)

PERSONA_BY_EMAIL = {persona.email: persona for persona in PERSONAS}

# Not a valid hash for any algorithm: nobody can sign in as a virtual student.
NO_PASSWORD = "!"


@dataclass(frozen=True)
class Bot:
    user: User
    persona: Persona


Bots = dict[int, Bot]


async def load_bots(session: AsyncSession) -> Bots:
    """Community students (from personas.py) and every student's personal candidates."""
    users = await repository.list_bots(session)
    personal = await profiles.list_profiles(
        session, [user.id for user in users if user.bot_owner_id is not None]
    )
    bots: Bots = {}
    for user in users:
        if user.bot_owner_id is None and user.email in PERSONA_BY_EMAIL:
            bots[user.id] = Bot(user, PERSONA_BY_EMAIL[user.email])
        elif user.id in personal:
            bots[user.id] = Bot(user, adaptation.persona_of(user, personal[user.id]))
    return bots


def own_candidates(bots: Bots, owner_id: int) -> dict[int, Bot]:
    """The personal candidates of one student, by type (1 = best fit)."""
    return {
        bot.user.bot_slot: bot
        for bot in bots.values()
        if bot.user.bot_owner_id == owner_id and bot.user.bot_slot is not None
    }


async def adapt_candidates(session: AsyncSession, owner: User) -> None:
    """Profile-saved handler: the student's five candidates follow the new profile."""
    await adaptation.adapt_for(session, owner)


def enable_adaptation() -> None:
    hooks.on_profile_saved(adapt_candidates)


# --- Seeding ---------------------------------------------------------------------------------


def _profile_of(persona: Persona) -> ProfileUpdate:
    return ProfileUpdate(
        full_name=persona.full_name,
        university=persona.university,
        year_of_study=persona.year_of_study,
        major=persona.major,
        courses=list(persona.courses),
        study_format=persona.study_format,
        study_days=list(persona.study_days),
        study_times=list(persona.study_times),
        about=persona.about,
        study_style=persona.style,
    )


async def _create_bot(session: AsyncSession, persona: Persona) -> User:
    # No password and no email confirmation: the account never signs in or receives email.
    user = User(email=persona.email, password_hash=NO_PASSWORD, is_bot=True)
    session.add(user)
    await session.flush()
    return user


async def _seed_content(session: AsyncSession, by_key: dict[str, User]) -> None:
    """Creates each starting group and post that does not exist yet (by owner and name)."""
    for seed_group in GROUPS:
        owner = by_key[seed_group.owner]
        if await repository.has_group_named(session, owner.id, seed_group.name):
            continue
        group = await groups.create_group(
            session,
            owner,
            GroupCreate(
                name=seed_group.name,
                course=seed_group.course,
                description=seed_group.description,
                max_members=seed_group.max_members,
            ),
        )
        for key in seed_group.members:
            detail = await membership.request_to_join(session, by_key[key], group.id, "")
            assert detail.my_request is not None
            await membership.respond_to_join(session, owner, detail.my_request.id, "accept")
        for key, text in seed_group.chat:
            await groups.send_group_message(session, by_key[key], group.id, text)

    for seed_post in POSTS:
        author = by_key[seed_post.author]
        if await repository.has_post_titled(session, author.id, seed_post.title):
            continue
        post = await forum.create_post(
            session,
            by_key[seed_post.author],
            PostCreate(title=seed_post.title, body=seed_post.body, course=seed_post.course),
        )
        for key, text in seed_post.comments:
            await forum.add_comment(session, by_key[key], post.id, text)


async def _retire(session: AsyncSession) -> None:
    """Removes server-run accounts that personas.py no longer describes.

    Only accounts nobody real has talked to are removed; one that a student already chats,
    studies or shares a group with stays (with a warning in the log), so no student loses
    a conversation.
    """
    for user in await repository.list_bots(session):
        # Personal candidates belong to their student and are kept up to date by adaptation.
        if user.email in PERSONA_BY_EMAIL or user.bot_owner_id is not None:
            continue
        if await repository.has_real_contacts(session, user.id):
            logger.warning("Kept retired virtual student %s: students interact with it", user.id)
            continue
        await session.delete(user)
        await session.commit()


async def _retire_content(session: AsyncSession, by_key: dict[str, User]) -> None:
    """Removes starting groups and posts that personas.py no longer lists.

    Like retired accounts, anything a real student joined, asked to join or commented on
    stays untouched.
    """
    key_of = {user.id: key for key, user in by_key.items()}
    wanted_groups = {(group.owner, group.name) for group in GROUPS}
    wanted_posts = {(post.author, post.title) for post in POSTS}
    for group in await repository.groups_owned_by(session, key_of):
        if (key_of[group.owner_id], group.name) in wanted_groups:
            continue
        if not await repository.group_has_real_students(session, group.id):
            await session.delete(group)
    for post in await repository.posts_by(session, key_of):
        if (key_of[post.author_id], post.title) in wanted_posts:
            continue
        if not await repository.post_has_real_comments(session, post.id):
            await session.delete(post)
    await session.commit()


async def seed(session: AsyncSession) -> int:
    """Brings the virtual students in line with personas.py; safe to run on every start.

    Creates missing students, updates their profiles from the personas (nobody else edits
    them), removes retired ones and adds starting groups and posts that don't exist yet.
    Returns the number of students created.
    """
    await _retire(session)
    existing = {
        bot.persona.key: bot.user
        for bot in (await load_bots(session)).values()
        if bot.user.bot_owner_id is None
    }
    by_key = dict(existing)
    for persona in PERSONAS:
        if persona.key not in by_key:
            by_key[persona.key] = await _create_bot(session, persona)
        await profiles.upsert_profile(session, by_key[persona.key], _profile_of(persona))
    await _retire_content(session, by_key)
    await _seed_content(session, by_key)
    # Students who signed up before candidates existed (or while they were off) get theirs.
    for student in await repository.students_with_profile(session):
        await adaptation.adapt_for(session, student)
    return len(by_key) - len(existing)


# --- Reactions -------------------------------------------------------------------------------


async def _best_bot_for(session: AsyncSession, bots: Bots, user_id: int) -> tuple[Bot, str] | None:
    """The bot sharing most courses with the student, and one shared course."""
    found = await profiles.list_profiles(session, [user_id, *bots])
    student = found.get(user_id)
    if student is None:
        return None
    student_courses = {course.id: course.name for course in student.courses}
    best: tuple[int, Bot, str] | None = None
    for bot_id, bot in bots.items():
        shared = [student_courses[c.id] for c in found[bot_id].courses if c.id in student_courses]
        if shared and (best is None or len(shared) > best[0]):
            best = (len(shared), bot, shared[0])
    return (best[1], best[2]) if best else None


async def _attempt(session: AsyncSession, action: Awaitable[object]) -> int:
    """Runs one reaction; a rule violation (someone changed the data meanwhile) skips it."""
    try:
        await action
    except AppError:
        await session.rollback()
        logger.debug("Bot action skipped", exc_info=True)
        return 0
    return 1


async def _connection(session: AsyncSession, connection_id: int) -> Connection:
    connection = await chat.get_connection(session, connection_id)
    if connection is None:
        raise NotFoundError("Chat not found")
    return connection


def _bot_in(bots: Bots, user_ids: tuple[int, int]) -> Bot:
    return next(bots[user_id] for user_id in user_ids if user_id in bots)


async def _accept_request(session: AsyncSession, bot: Bot, request_id: int) -> None:
    read = await study_requests.respond(session, bot.user, request_id, "accept")
    if read.connection_id is not None:
        text = replies.greeting(bot.persona, read.course)
        await chat.send_message(session, bot.user, read.connection_id, text)


async def _answer_chat(
    session: AsyncSession, bots: Bots, connection_id: int, message_id: int, body: str
) -> None:
    connection = await _connection(session, connection_id)
    bot = _bot_in(bots, chat.participants(connection))
    text = replies.chat_reply(bot.persona, body, message_id)
    await chat.send_message(session, bot.user, connection_id, text)


def _local_day(proposal: StudySession) -> StudyDay:
    """Day of the week of the session where the students live (settings.timezone)."""
    local = as_utc(proposal.starts_at).astimezone(ZoneInfo(settings.timezone))
    return WEEK_ORDER[local.weekday()]


async def _answer_session(session: AsyncSession, bots: Bots, proposal: StudySession) -> None:
    """Accepts a proposal on one of the student's free days, declines it otherwise."""
    connection_id = cast(int, proposal.connection_id)
    connection = await _connection(session, connection_id)
    bot = _bot_in(bots, chat.participants(connection))
    day = _local_day(proposal)
    if day in bot.persona.study_days:
        await study_sessions.respond(session, bot.user, proposal.id, "accept")
        text = replies.session_accepted(proposal.title)
    else:
        await study_sessions.respond(session, bot.user, proposal.id, "decline")
        text = replies.session_declined(bot.persona, day)
    await chat.send_message(session, bot.user, connection_id, text)


async def _answer_join(
    session: AsyncSession, owner: Bot, request_id: int, group_id: int, user_id: int
) -> None:
    group = await groups.get_group(session, group_id)
    if len(await groups.member_ids(session, group_id)) >= group.max_members:
        await membership.respond_to_join(session, owner.user, request_id, "decline")
        return
    await membership.respond_to_join(session, owner.user, request_id, "accept")
    name = (await profiles.get_summaries(session, [user_id]))[user_id].full_name
    await groups.send_group_message(session, owner.user, group_id, replies.group_welcome(name))


async def _answer_group_chat(
    session: AsyncSession, bots: Bots, group_id: int, message_id: int, body: str
) -> None:
    members = await repository.group_bot_members(session, group_id, bots)
    bot = bots[members[message_id % len(members)]]
    text = replies.chat_reply(bot.persona, body, message_id)
    await groups.send_group_message(session, bot.user, group_id, text)


async def _send_request(
    session: AsyncSession, bot: Bot, receiver_id: int, course: str | None, message: str
) -> None:
    await study_requests.create_request(
        session,
        bot.user,
        StudyRequestCreate(receiver_id=receiver_id, course=course, message=message),
    )


# Who reacts first among a student's candidates; the best fit (type 1) is left for the
# student to contact, so a request from them never meets one already on its way.
REACTION_ORDER = (2, 3, 4, 1)


def _reacting_candidate(
    candidates: dict[int, Bot], course: str | None
) -> tuple[Bot, str | None] | None:
    ordered = [candidates[slot] for slot in REACTION_ORDER if slot in candidates]
    for bot in ordered:
        if course is None or course in bot.persona.courses:
            return bot, course or (bot.persona.courses[0] if bot.persona.courses else None)
    return (ordered[0], course) if ordered else None


async def _comment_post(
    session: AsyncSession, bots: Bots, post_id: int, author_id: int, course_id: int | None
) -> None:
    course = (
        (await profiles.course_names(session, [course_id])).get(course_id) if course_id else None
    )
    own = _reacting_candidate(own_candidates(bots, author_id), course)
    community = {i: b for i, b in bots.items() if b.user.bot_owner_id is None}
    match = (own[0], own[1] or "") if own else await _best_bot_for(session, community, author_id)
    if match is None and not community:
        return
    bot = match[0] if match else community[sorted(community)[post_id % len(community)]]
    await forum.add_comment(session, bot.user, post_id, replies.forum_comment(course))
    # Already partners or a request is pending: the comment alone is enough.
    await _attempt(
        session, _send_request(session, bot, author_id, course or (match[1] if match else None), "")
    )


async def _greet(session: AsyncSession, bots: Bots, connection_id: int) -> None:
    """The first message in a chat that started when a student accepted a bot's invitation."""
    connection = await _connection(session, connection_id)
    bot = _bot_in(bots, chat.participants(connection))
    student_id = chat.partner_id(connection, bot.user.id)
    match = await _best_bot_for(session, {bot.user.id: bot}, student_id)
    text = replies.greeting(bot.persona, match[1] if match else None)
    await chat.send_message(session, bot.user, connection_id, text)


async def _invite(session: AsyncSession, bots: Bots, student_id: int) -> None:
    """A strong but not the best fit writes first; the best fit waits for the student."""
    candidates = own_candidates(bots, student_id)
    candidate = candidates.get(2)
    if candidate is None:
        return
    match = await _best_bot_for(session, {candidate.user.id: candidate}, student_id)
    if match is not None:
        bot, course = match
        message = replies.invitation(bot.persona, course)
        await _send_request(session, bot, student_id, course, message)


async def _ask_to_join(session: AsyncSession, bots: Bots, group_id: int) -> None:
    """One of the owner's candidates who takes the course asks to join the student's group."""
    group = await groups.get_group(session, group_id)
    course = (await profiles.course_names(session, [group.course_id])).get(group.course_id)
    candidates = own_candidates(bots, group.owner_id)
    takers = [
        candidates[slot]
        for slot in (1, *REACTION_ORDER)
        if slot in candidates and course in candidates[slot].persona.courses
    ]
    if takers:
        await membership.request_to_join(
            session, takers[0].user, group_id, replies.join_request(takers[0].persona, course)
        )


async def _answer_invite(session: AsyncSession, bots: Bots, invite: GroupInvite) -> None:
    """Accepts an invitation to a group with a free place, declines it otherwise."""
    bot = bots[invite.user_id]
    group = await groups.get_group(session, invite.group_id)
    if len(await groups.member_ids(session, group.id)) >= group.max_members:
        await invites.respond_to_invite(session, bot.user, invite.id, "decline")
        return
    await invites.respond_to_invite(session, bot.user, invite.id, "accept")
    course = (await profiles.course_names(session, [group.course_id])).get(group.course_id)
    await groups.send_group_message(
        session, bot.user, group.id, replies.joined_group(bot.persona, course)
    )


async def _greet_group(session: AsyncSession, bots: Bots, group_id: int, bot_id: int) -> None:
    group = await groups.get_group(session, group_id)
    course = (await profiles.course_names(session, [group.course_id])).get(group.course_id)
    bot = bots[bot_id]
    await groups.send_group_message(
        session, bot.user, group_id, replies.joined_group(bot.persona, course)
    )


async def act(session: AsyncSession, now: datetime | None = None) -> int:
    """Answers everything that waited long enough. Returns the number of things done."""
    now = now or utcnow()
    bots = await load_bots(session)
    if not bots:
        return 0
    before = now - REPLY_DELAY
    jobs: list[Awaitable[object]] = []

    for request in await repository.pending_requests_to(session, bots, before):
        jobs.append(_accept_request(session, bots[request.receiver_id], request.id))
    for connection in await repository.silent_chats(session, bots, before):
        jobs.append(_greet(session, bots, connection.id))
    for message in await repository.unanswered_chats(session, bots, before):
        assert message.connection_id is not None
        jobs.append(_answer_chat(session, bots, message.connection_id, message.id, message.body))
    for proposal in await repository.proposed_sessions_to(session, bots, before):
        jobs.append(_answer_session(session, bots, proposal))
    for join, owner_id in await repository.pending_joins_to(session, bots, before):
        jobs.append(_answer_join(session, bots[owner_id], join.id, join.group_id, join.user_id))
    for message in await repository.unanswered_group_chats(session, bots, before):
        assert message.group_id is not None
        jobs.append(_answer_group_chat(session, bots, message.group_id, message.id, message.body))
    for post in await repository.posts_without_bot_comment(session, bots, before):
        jobs.append(_comment_post(session, bots, post.id, post.author_id, post.course_id))
    for profile in await repository.students_without_bot_contact(session, bots, now - INVITE_DELAY):
        jobs.append(_invite(session, bots, profile.user_id))
    for invite in await repository.pending_invites_to(session, bots, before):
        jobs.append(_answer_invite(session, bots, invite))
    for group in await repository.groups_awaiting_candidate(session, now - INVITE_DELAY):
        jobs.append(_ask_to_join(session, bots, group.id))
    for group_id, bot_id in await repository.silent_candidate_members(session):
        if bot_id in bots:
            jobs.append(_greet_group(session, bots, group_id, bot_id))

    done = 0
    for job in jobs:
        done += await _attempt(session, job)
    return done


async def run_bot_loop() -> None:
    try:
        async with SessionFactory() as session:
            created = await seed(session)
            if created:
                logger.info("Created %s virtual students", created)
    except Exception:
        logger.exception("Setting up virtual students failed")
    while True:
        try:
            async with SessionFactory() as session:
                await act(session)
        except Exception:
            logger.exception("Virtual students failed to act")
        await asyncio.sleep(settings.bot_tick_seconds)
