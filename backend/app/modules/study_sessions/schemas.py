from typing import Annotated, Literal

from pydantic import AfterValidator, AwareDatetime, BaseModel, ConfigDict, Field

from app.core.time import UtcDatetime, as_utc
from app.modules.profiles.schemas import ProfileSummary

SessionStatus = Literal["proposed", "accepted", "declined", "cancelled"]
SessionFormat = Literal["in_person", "online"]
SessionScope = Literal["upcoming", "past"]


class StudySessionCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=120)
    # Any time zone is accepted and stored as UTC, so every database reads it back the same.
    starts_at: Annotated[AwareDatetime, AfterValidator(as_utc)]
    duration_minutes: int = Field(ge=15, le=480)
    format: SessionFormat
    location: str = Field(default="", max_length=200)


# Editing takes the same fields as creating.
StudySessionUpdate = StudySessionCreate


class StudySessionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    connection_id: int | None
    group_id: int | None
    proposer_id: int
    title: str
    starts_at: UtcDatetime
    duration_minutes: int
    format: SessionFormat
    location: str
    status: SessionStatus
    created_at: UtcDatetime
    responded_at: UtcDatetime | None


class GroupRef(BaseModel):
    id: int
    name: str
    owner_id: int


class StudySessionListItem(StudySessionRead):
    # The partner for pair sessions, the group for group sessions, neither for personal ones.
    partner: ProfileSummary | None
    group: GroupRef | None
