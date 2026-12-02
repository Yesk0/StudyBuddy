from fastapi import APIRouter, status

from app.core.database import DbSession
from app.modules.auth.dependencies import VerifiedUser
from app.modules.study_sessions import service
from app.modules.study_sessions.schemas import (
    SessionScope,
    StudySessionCreate,
    StudySessionListItem,
    StudySessionRead,
    StudySessionUpdate,
)

router = APIRouter(tags=["sessions"])


@router.post(
    "/connections/{connection_id}/sessions",
    response_model=StudySessionRead,
    status_code=status.HTTP_201_CREATED,
)
async def propose_session(
    connection_id: int, data: StudySessionCreate, user: VerifiedUser, session: DbSession
) -> StudySessionRead:
    return await service.propose_session(session, user, connection_id, data)


@router.post(
    "/groups/{group_id}/sessions",
    response_model=StudySessionRead,
    status_code=status.HTTP_201_CREATED,
)
async def schedule_group_session(
    group_id: int, data: StudySessionCreate, user: VerifiedUser, session: DbSession
) -> StudySessionRead:
    return await service.schedule_group_session(session, user, group_id, data)


@router.post("/sessions", response_model=StudySessionRead, status_code=status.HTTP_201_CREATED)
async def create_personal_session(
    data: StudySessionCreate, user: VerifiedUser, session: DbSession
) -> StudySessionRead:
    return await service.create_personal_session(session, user, data)


@router.put("/sessions/{session_id}", response_model=StudySessionRead)
async def update_session(
    session_id: int, data: StudySessionUpdate, user: VerifiedUser, session: DbSession
) -> StudySessionRead:
    return await service.update_session(session, user, session_id, data)


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_session(session_id: int, user: VerifiedUser, session: DbSession) -> None:
    await service.delete_session(session, user, session_id)


@router.get("/sessions", response_model=list[StudySessionListItem])
async def list_sessions(
    user: VerifiedUser, session: DbSession, scope: SessionScope = "upcoming"
) -> list[StudySessionListItem]:
    return await service.list_sessions(session, user, scope)


@router.post("/sessions/{session_id}/accept", response_model=StudySessionRead)
async def accept_session(
    session_id: int, user: VerifiedUser, session: DbSession
) -> StudySessionRead:
    return await service.respond(session, user, session_id, "accept")


@router.post("/sessions/{session_id}/decline", response_model=StudySessionRead)
async def decline_session(
    session_id: int, user: VerifiedUser, session: DbSession
) -> StudySessionRead:
    return await service.respond(session, user, session_id, "decline")


@router.post("/sessions/{session_id}/cancel", response_model=StudySessionRead)
async def cancel_session(
    session_id: int, user: VerifiedUser, session: DbSession
) -> StudySessionRead:
    return await service.respond(session, user, session_id, "cancel")
