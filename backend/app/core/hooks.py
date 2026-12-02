"""Tiny in-process observer: modules react to events of other modules without importing them.

The profiles module announces "a student saved the profile"; whoever cares (the module that
adapts personal study-partner candidates) subscribes at startup.
"""

import logging
from collections.abc import Awaitable, Callable

from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.users.models import User

logger = logging.getLogger(__name__)

ProfileSavedHandler = Callable[[AsyncSession, User], Awaitable[None]]

_profile_saved: list[ProfileSavedHandler] = []


def on_profile_saved(handler: ProfileSavedHandler) -> None:
    if handler not in _profile_saved:
        _profile_saved.append(handler)


def clear_profile_saved() -> None:
    _profile_saved.clear()


async def profile_saved(session: AsyncSession, user: User) -> None:
    """Runs the subscribers; a failing one is logged and never breaks saving the profile."""
    for handler in list(_profile_saved):
        try:
            await handler(session, user)
        except Exception:
            await session.rollback()
            logger.exception("A profile-saved handler failed for user %s", user.id)
