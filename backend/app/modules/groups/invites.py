"""The group owner invites a student; the student accepts or declines."""

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.exceptions import BadRequestError, ConflictError, ForbiddenError, NotFoundError
from app.common.workflow import PENDING, ResponseAction, status_after
from app.core.realtime import manager
from app.core.time import utcnow
from app.modules.groups import repository
from app.modules.groups.models import GroupInvite, GroupMember
from app.modules.groups.schemas import GroupDetail, GroupInviteRead
from app.modules.groups.service import (
    MAX_GROUPS_PER_USER,
    build_invite_reads,
    get_detail,
    member_ids,
    notify_group,
)
from app.modules.profiles.service import get_profile
from app.modules.users.models import User, visible_to

DECLINED = status_after("decline")


async def invite_student(
    session: AsyncSession, owner: User, group_id: int, user_id: int
) -> GroupDetail:
    # Locked: inviting, joining and answering for this group happen one at a time.
    group = await repository.get_group(session, group_id, for_update=True)
    if group is None:
        raise NotFoundError("Group not found")
    if group.owner_id != owner.id:
        raise ForbiddenError("Only the group owner can invite students")
    if user_id == owner.id:
        raise BadRequestError("You are already in this group")
    receiver = await get_profile(session, user_id)
    if receiver is None or not visible_to(receiver.user, owner.id):
        raise NotFoundError("Student not found")

    members = await member_ids(session, group_id)
    if user_id in members:
        raise ConflictError("This student is already in the group")
    if len(members) >= group.max_members:
        raise ConflictError("This group is full")
    asked = {r.status for r in await repository.join_requests_of(session, user_id, [group_id])}
    if PENDING in asked:
        raise ConflictError("This student already asked to join: accept their request instead")
    previous = {i.status for i in await repository.invites_for(session, group_id, user_id)}
    if PENDING in previous:
        raise ConflictError("You already invited this student")
    if DECLINED in previous:
        raise ConflictError("This student declined your invitation")

    invite = GroupInvite(group_id=group_id, user_id=user_id, invited_by_id=owner.id)
    await repository.add(session, invite)
    await session.commit()
    [read] = await build_invite_reads(session, [invite])
    await manager.notify([user_id], "group.invite", read)
    await notify_group(session, group_id)
    return await get_detail(session, owner, group_id)


async def list_my_invites(session: AsyncSession, user: User) -> list[GroupInviteRead]:
    return await build_invite_reads(
        session, list(await repository.pending_invites_of_user(session, user.id))
    )


async def respond_to_invite(
    session: AsyncSession, user: User, invite_id: int, action: ResponseAction
) -> GroupDetail:
    invite = await repository.get_invite(session, invite_id, for_update=True)
    group = (
        await repository.get_group(session, invite.group_id, for_update=True) if invite else None
    )
    if invite is None or group is None:
        raise NotFoundError("Invitation not found")
    # The student answers; the owner (or whoever invited) can take the invitation back.
    sees_it = user.id in (invite.user_id, invite.invited_by_id, group.owner_id)
    if not sees_it:
        raise NotFoundError("Invitation not found")
    withdraws = action == "cancel"
    allowed = (
        user.id in (invite.invited_by_id, group.owner_id)
        if withdraws
        else user.id == invite.user_id
    )
    if not allowed:
        raise ForbiddenError("You can't do this with this invitation")
    if invite.status != PENDING:
        raise ConflictError("This invitation was already answered")

    if action == "accept":
        if len(await member_ids(session, group.id)) >= group.max_members:
            raise ConflictError("The group is already full")
        if await repository.count_memberships(session, user.id) >= MAX_GROUPS_PER_USER:
            raise ConflictError(f"You can be in at most {MAX_GROUPS_PER_USER} groups")
        await repository.add(session, GroupMember(group_id=group.id, user_id=user.id))

    invite.status = status_after(action)
    invite.responded_at = utcnow()
    await session.commit()
    await notify_group(session, group.id, invite.user_id, invite.invited_by_id)
    return await get_detail(session, user, group.id)
