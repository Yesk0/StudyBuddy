"""Read-only queries that find what the demo students still have to answer.

Bots only read here; every change goes through the other modules' services, so bots follow
exactly the same rules (and send the same realtime events) as real students.
"""

from collections.abc import Collection, Sequence
from datetime import datetime

from sqlalchemy import ColumnElement, and_, exists, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.workflow import PENDING
from app.modules.chat.models import Connection, Message
from app.modules.forum.models import ForumComment, ForumPost
from app.modules.groups.models import GroupInvite, GroupJoinRequest, GroupMember, StudyGroup
from app.modules.profiles.models import Profile
from app.modules.study_requests.models import StudyRequest
from app.modules.study_sessions.models import StudySession
from app.modules.users.models import User


async def list_bots(session: AsyncSession) -> Sequence[User]:
    return (await session.scalars(select(User).where(User.is_bot.is_(True)))).all()


async def pending_requests_to(
    session: AsyncSession, bot_ids: Collection[int], before: datetime
) -> Sequence[StudyRequest]:
    return (
        await session.scalars(
            select(StudyRequest).where(
                StudyRequest.receiver_id.in_(bot_ids),
                StudyRequest.status == PENDING,
                StudyRequest.created_at <= before,
            )
        )
    ).all()


def _involves(bot_ids: Collection[int]) -> ColumnElement[bool]:
    return or_(Connection.user_a_id.in_(bot_ids), Connection.user_b_id.in_(bot_ids))


async def unanswered_chats(
    session: AsyncSession, bot_ids: Collection[int], before: datetime
) -> Sequence[Message]:
    """The last message of each chat with a bot, when a student wrote it."""
    last_ids = (
        select(func.max(Message.id))
        .join(Connection, Connection.id == Message.connection_id)
        .where(_involves(bot_ids))
        .group_by(Message.connection_id)
    )
    return (
        await session.scalars(
            select(Message).where(
                Message.id.in_(last_ids),
                Message.sender_id.not_in(bot_ids),
                Message.session_id.is_(None),
                Message.created_at <= before,
            )
        )
    ).all()


async def silent_chats(
    session: AsyncSession, bot_ids: Collection[int], before: datetime
) -> Sequence[Connection]:
    """Chats with a bot where nobody has written yet."""
    has_messages = exists().where(Message.connection_id == Connection.id)
    return (
        await session.scalars(
            select(Connection).where(
                _involves(bot_ids), Connection.created_at <= before, ~has_messages
            )
        )
    ).all()


async def proposed_sessions_to(
    session: AsyncSession, bot_ids: Collection[int], before: datetime
) -> Sequence[StudySession]:
    return (
        await session.scalars(
            select(StudySession)
            .join(Connection, Connection.id == StudySession.connection_id)
            .where(
                _involves(bot_ids),
                StudySession.status == "proposed",
                StudySession.proposer_id.not_in(bot_ids),
                StudySession.created_at <= before,
            )
        )
    ).all()


async def pending_joins_to(
    session: AsyncSession, bot_ids: Collection[int], before: datetime
) -> Sequence[tuple[GroupJoinRequest, int]]:
    """Join requests to groups owned by bots, with the owner id."""
    rows = await session.execute(
        select(GroupJoinRequest, StudyGroup.owner_id)
        .join(StudyGroup, StudyGroup.id == GroupJoinRequest.group_id)
        .where(
            StudyGroup.owner_id.in_(bot_ids),
            GroupJoinRequest.status == PENDING,
            GroupJoinRequest.created_at <= before,
        )
    )
    return [(request, owner_id) for request, owner_id in rows]


async def unanswered_group_chats(
    session: AsyncSession, bot_ids: Collection[int], before: datetime
) -> Sequence[Message]:
    """The last message of each group with a bot member, when a student wrote it."""
    groups_with_bots = select(GroupMember.group_id).where(GroupMember.user_id.in_(bot_ids))
    last_ids = (
        select(func.max(Message.id))
        .where(Message.group_id.in_(groups_with_bots))
        .group_by(Message.group_id)
    )
    return (
        await session.scalars(
            select(Message).where(
                Message.id.in_(last_ids),
                Message.sender_id.not_in(bot_ids),
                Message.session_id.is_(None),
                Message.created_at <= before,
            )
        )
    ).all()


async def group_bot_members(
    session: AsyncSession, group_id: int, bot_ids: Collection[int]
) -> list[int]:
    rows = await session.scalars(
        select(GroupMember.user_id)
        .where(GroupMember.group_id == group_id, GroupMember.user_id.in_(bot_ids))
        .order_by(GroupMember.joined_at)
    )
    return list(rows)


async def posts_without_bot_comment(
    session: AsyncSession, bot_ids: Collection[int], before: datetime
) -> Sequence[ForumPost]:
    commented = exists().where(
        ForumComment.post_id == ForumPost.id, ForumComment.author_id.in_(bot_ids)
    )
    return (
        await session.scalars(
            select(ForumPost).where(
                ForumPost.author_id.not_in(bot_ids),
                ForumPost.created_at <= before,
                ~commented,
            )
        )
    ).all()


async def students_without_bot_contact(
    session: AsyncSession, bot_ids: Collection[int], before: datetime
) -> Sequence[Profile]:
    """Real students with a profile who have no study request to or from any bot yet."""
    contacted = exists().where(
        or_(
            and_(
                StudyRequest.sender_id.in_(bot_ids),
                StudyRequest.receiver_id == Profile.user_id,
            ),
            and_(
                StudyRequest.receiver_id.in_(bot_ids),
                StudyRequest.sender_id == Profile.user_id,
            ),
        )
    )
    return (
        await session.scalars(
            select(Profile).where(
                Profile.user_id.not_in(bot_ids),
                Profile.updated_at <= before,
                ~contacted,
            )
        )
    ).all()


async def has_group_named(session: AsyncSession, owner_id: int, name: str) -> bool:
    found = await session.scalar(
        select(StudyGroup.id).where(StudyGroup.owner_id == owner_id, StudyGroup.name == name)
    )
    return found is not None


async def has_post_titled(session: AsyncSession, author_id: int, title: str) -> bool:
    found = await session.scalar(
        select(ForumPost.id).where(ForumPost.author_id == author_id, ForumPost.title == title)
    )
    return found is not None


async def has_real_contacts(session: AsyncSession, bot_id: int) -> bool:
    """Whether any real student chats, has a request, shares a group or a thread with the bot."""
    real = select(User.id).where(User.is_bot.is_(False))
    checks = (
        select(Connection.id).where(
            or_(
                and_(Connection.user_a_id == bot_id, Connection.user_b_id.in_(real)),
                and_(Connection.user_b_id == bot_id, Connection.user_a_id.in_(real)),
            )
        ),
        select(StudyRequest.id).where(
            or_(
                and_(StudyRequest.sender_id == bot_id, StudyRequest.receiver_id.in_(real)),
                and_(StudyRequest.receiver_id == bot_id, StudyRequest.sender_id.in_(real)),
            )
        ),
        select(GroupMember.user_id).where(
            GroupMember.group_id.in_(
                select(GroupMember.group_id).where(GroupMember.user_id == bot_id)
            ),
            GroupMember.user_id.in_(real),
        ),
        select(ForumComment.id)
        .join(ForumPost, ForumPost.id == ForumComment.post_id)
        .where(
            or_(
                and_(ForumPost.author_id == bot_id, ForumComment.author_id.in_(real)),
                and_(ForumComment.author_id == bot_id, ForumPost.author_id.in_(real)),
            )
        ),
    )
    for check in checks:
        if await session.scalar(check.limit(1)) is not None:
            return True
    return False


async def groups_owned_by(session: AsyncSession, bot_ids: Collection[int]) -> Sequence[StudyGroup]:
    return (await session.scalars(select(StudyGroup).where(StudyGroup.owner_id.in_(bot_ids)))).all()


async def posts_by(session: AsyncSession, bot_ids: Collection[int]) -> Sequence[ForumPost]:
    return (await session.scalars(select(ForumPost).where(ForumPost.author_id.in_(bot_ids)))).all()


async def group_has_real_students(session: AsyncSession, group_id: int) -> bool:
    """A real student is a member, asked to join, or wrote in the group chat."""
    real = select(User.id).where(User.is_bot.is_(False))
    checks = (
        select(GroupMember.user_id).where(
            GroupMember.group_id == group_id, GroupMember.user_id.in_(real)
        ),
        select(GroupJoinRequest.id).where(
            GroupJoinRequest.group_id == group_id, GroupJoinRequest.user_id.in_(real)
        ),
        select(Message.id).where(Message.group_id == group_id, Message.sender_id.in_(real)),
    )
    for check in checks:
        if await session.scalar(check.limit(1)) is not None:
            return True
    return False


async def post_has_real_comments(session: AsyncSession, post_id: int) -> bool:
    real = select(User.id).where(User.is_bot.is_(False))
    found = await session.scalar(
        select(ForumComment.id)
        .where(ForumComment.post_id == post_id, ForumComment.author_id.in_(real))
        .limit(1)
    )
    return found is not None


async def personal_bots(session: AsyncSession, owner_id: int) -> Sequence[User]:
    return (
        await session.scalars(
            select(User).where(User.bot_owner_id == owner_id).order_by(User.bot_slot)
        )
    ).all()


async def students_with_profile(session: AsyncSession) -> Sequence[User]:
    """Real students who filled in their profile."""
    return (
        await session.scalars(
            select(User)
            .join(Profile, Profile.user_id == User.id)
            .where(User.is_bot.is_(False))
            .order_by(User.id)
        )
    ).all()


async def groups_awaiting_candidate(
    session: AsyncSession, before: datetime
) -> Sequence[StudyGroup]:
    """Groups of real students with a free spot that none of the owner's candidates
    has joined or asked to join yet."""
    owner_candidates = select(User.id).where(User.bot_owner_id == StudyGroup.owner_id)
    asked = exists().where(
        GroupJoinRequest.group_id == StudyGroup.id,
        GroupJoinRequest.user_id.in_(owner_candidates),
    )
    joined = exists().where(
        GroupMember.group_id == StudyGroup.id, GroupMember.user_id.in_(owner_candidates)
    )
    members = select(func.count()).where(GroupMember.group_id == StudyGroup.id).scalar_subquery()
    real_owner = select(User.id).where(User.is_bot.is_(False))
    return (
        await session.scalars(
            select(StudyGroup).where(
                StudyGroup.owner_id.in_(real_owner),
                StudyGroup.created_at <= before,
                members < StudyGroup.max_members,
                ~asked,
                ~joined,
            )
        )
    ).all()


async def silent_candidate_members(session: AsyncSession) -> Sequence[tuple[int, int]]:
    """(group id, candidate id) for candidates who joined their owner's group and haven't
    written in its chat yet."""
    wrote = exists().where(
        Message.group_id == GroupMember.group_id, Message.sender_id == GroupMember.user_id
    )
    rows = await session.execute(
        select(GroupMember.group_id, GroupMember.user_id)
        .join(User, User.id == GroupMember.user_id)
        .join(StudyGroup, StudyGroup.id == GroupMember.group_id)
        .where(User.bot_owner_id == StudyGroup.owner_id, ~wrote)
    )
    return [(group_id, user_id) for group_id, user_id in rows]


async def pending_invites_to(
    session: AsyncSession, bot_ids: Collection[int], before: datetime
) -> Sequence[GroupInvite]:
    """Group invitations addressed to a bot that waited long enough."""
    return (
        await session.scalars(
            select(GroupInvite).where(
                GroupInvite.user_id.in_(bot_ids),
                GroupInvite.status == PENDING,
                GroupInvite.created_at <= before,
            )
        )
    ).all()
