"""What a demo student says. Rule-based and deterministic, so it is easy to test."""

import re

from app.modules.bots.personas import Persona

_GREETING = re.compile(r"\b(hi|hey|hello|привет|салем|сәлем|здравствуй\w*)\b", re.IGNORECASE)
_THANKS = re.compile(r"\b(thanks?|thank you|thx|спасибо|рахмет)\b", re.IGNORECASE)
_SCHEDULE = re.compile(
    r"\b(when|time|today|tomorrow|schedule|meet|когда|время|завтра|сегодня|встрет\w*)\b",
    re.IGNORECASE,
)
_HELP = re.compile(
    r"\b(help|explain|understand|how|question|помоги\w*|объясни\w*|как|вопрос)\b", re.IGNORECASE
)
_BYE = re.compile(r"\b(bye|see you|пока|до встречи)\b", re.IGNORECASE)

_SMALL_TALK = (
    "Good idea! {style}.",
    "Agreed. Let's make a short plan of the topics first so we don't waste time.",
    "Makes sense. I'll review my lecture notes and we can compare.",
    "Nice, that's exactly what I wanted to go through too.",
)


def _pick(options: tuple[str, ...], seed: int) -> str:
    return options[seed % len(options)]


def greeting(persona: Persona, course: str | None) -> str:
    topic = f" for {course}" if course else ""
    return (
        f"Hi! I'm {persona.first_name}, {persona.major} year {persona.year_of_study}. "
        f"Happy to study together{topic}. {persona.style}."
    )


def invitation(persona: Persona, course: str) -> str:
    return f"Hi! I'm {persona.first_name}. I see we both take {course}. Want to prepare together?"


def chat_reply(persona: Persona, text: str, seed: int) -> str:
    if _BYE.search(text):
        return "See you! Write any time."
    if _THANKS.search(text):
        return "Anytime! Good luck with your studies."
    if _SCHEDULE.search(text):
        days = ", ".join(day.title() for day in persona.study_days)
        return (
            f"I'm usually free on {days}. Use “Propose session” above the chat "
            "and pick a time that works for you."
        )
    if _HELP.search(text):
        return (
            "Sure, let's figure it out together. Send me the exact task or topic "
            "and I'll share how I solved it."
        )
    if _GREETING.search(text):
        return "Hey! Nice to meet you. What would you like to start with?"
    return _pick(_SMALL_TALK, seed).format(style=persona.style)


def session_accepted(title: str) -> str:
    return f"Accepted “{title}”. See you there!"


def group_welcome(name: str) -> str:
    first_name = name.split()[0]
    return f"Welcome to the group, {first_name}! Tell us which topics you want to cover."


def forum_comment(course: str | None) -> str:
    if course:
        return (
            f"I'm also preparing for {course}. I've sent you a study request, "
            "let's practice together!"
        )
    return "Interesting! I've sent you a study request, let's talk in the chat."
