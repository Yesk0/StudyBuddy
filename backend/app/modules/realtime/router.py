import asyncio
import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status

from app.core.database import SessionFactory
from app.core.realtime import manager
from app.modules.auth.service import is_verified, user_from_token
from app.modules.users.models import User

router = APIRouter(tags=["realtime"])

# How long a fresh socket may stay open before it says who it is.
AUTH_TIMEOUT_SECONDS = 10


async def _authenticate(websocket: WebSocket) -> User | None:
    """Reads the first frame, {"type": "auth", "token": "..."}.

    The token travels inside the socket rather than in the URL, so it never lands in
    access logs of the server or of proxies in between.
    """
    try:
        frame = json.loads(await asyncio.wait_for(websocket.receive_text(), AUTH_TIMEOUT_SECONDS))
    except (TimeoutError, ValueError, KeyError):
        return None
    if not isinstance(frame, dict) or frame.get("type") != "auth":
        return None
    token = frame.get("token")
    if not isinstance(token, str):
        return None
    async with SessionFactory() as session:
        user = await user_from_token(session, token)
    return user if user is not None and is_verified(user) else None


@router.websocket("/ws")
async def events(websocket: WebSocket) -> None:
    """Pushes events to the signed-in user: request.*, message.created, session.updated."""
    await websocket.accept()
    try:
        user = await _authenticate(websocket)
        if user is None:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
        await websocket.send_json({"type": "ready", "payload": None})
    except WebSocketDisconnect:
        return

    manager.connect(user.id, websocket)
    try:
        while True:
            if await websocket.receive_text() == "ping":
                await websocket.send_json({"type": "pong", "payload": None})
    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(user.id, websocket)
