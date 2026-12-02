from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    SmallInteger,
    String,
    UniqueConstraint,
    false,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class User(Base):
    __tablename__ = "users"
    __table_args__ = (UniqueConstraint("bot_owner_id", "bot_slot", name="uq_users_bot_owner_slot"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    # Students run by the server (see app/modules/bots), so the app is never empty.
    is_bot: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    # Set for a student adapted to one real student (their personal study-partner candidates);
    # empty for real students and for the shared community students.
    bot_owner_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    # Which of the five candidate types (1 = best fit ... 5 = least) a personal student is.
    bot_slot: Mapped[int | None] = mapped_column(SmallInteger)
    email_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


def visible_to(user: User, viewer_id: int) -> bool:
    """Whether `viewer_id` may find and contact `user`.

    Everyone sees real students and the shared community students; a personal candidate is
    seen only by the student it was adapted to, so two students never share one.
    """
    return user.bot_owner_id is None or user.bot_owner_id == viewer_id
