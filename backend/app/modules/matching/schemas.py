from typing import Literal

from pydantic import BaseModel

from app.modules.profiles.schemas import StudyDay, StudyFormat, StudyTime

MatchStatus = Literal["none", "outgoing", "incoming", "connected", "declined"]


class MatchCandidate(BaseModel):
    user_id: int
    full_name: str
    university: str
    year_of_study: int
    major: str
    is_bot: bool
    study_format: StudyFormat
    # Shown on the card; they don't change the score.
    study_times: list[StudyTime]
    about: str
    study_style: str
    shared_courses: list[str]
    shared_days: list[StudyDay]
    score: int
    status: MatchStatus
    request_id: int | None
    connection_id: int | None
