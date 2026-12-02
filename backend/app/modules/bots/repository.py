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
from app.modules.groups.models import GroupJoinRequest, GroupMember, StudyGroup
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
