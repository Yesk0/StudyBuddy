from fastapi import APIRouter, Request, status

from app.core.database import DbSession
from app.core.rate_limit import limiter
from app.modules.auth import service
from app.modules.auth.dependencies import CurrentUser
from app.modules.auth.schemas import Credentials, TokenResponse, VerifyEmailRequest, Viewer

router = APIRouter(prefix="/auth", tags=["auth"])

# Generous enough for a whole campus behind one address, tight enough to stop guessing.
LOGIN_PER_ACCOUNT = (10, 5 * 60)
LOGIN_PER_CLIENT = (50, 5 * 60)
REGISTER_PER_CLIENT = (30, 10 * 60)


def _client(request: Request) -> str:
    # Behind a proxy uvicorn takes this from X-Forwarded-For (see the Dockerfile).
    return request.client.host if request.client else "unknown"


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(data: Credentials, request: Request, session: DbSession) -> TokenResponse:
    limiter.check(f"register:{_client(request)}", *REGISTER_PER_CLIENT)
    return await service.register(session, data)


@router.post("/login", response_model=TokenResponse)
async def login(data: Credentials, request: Request, session: DbSession) -> TokenResponse:
    limiter.check(f"login:{data.email.strip().lower()}", *LOGIN_PER_ACCOUNT)
    limiter.check(f"login-client:{_client(request)}", *LOGIN_PER_CLIENT)
    return await service.login(session, data)


@router.get("/me", response_model=Viewer)
async def me(user: CurrentUser, session: DbSession) -> Viewer:
    return await service.get_viewer(session, user)


@router.post("/verify", status_code=status.HTTP_204_NO_CONTENT)
async def verify_email(data: VerifyEmailRequest, user: CurrentUser, session: DbSession) -> None:
    await service.verify_email(session, user, data.code)


@router.post("/verify/resend", status_code=status.HTTP_204_NO_CONTENT)
async def resend_code(user: CurrentUser, session: DbSession) -> None:
    await service.resend_code(session, user)
