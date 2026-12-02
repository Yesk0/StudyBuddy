"""What a virtual student says. Rule-based and deterministic, so it is easy to test."""

import re

from app.modules.bots.personas import TIME_HOURS, Persona
from app.modules.profiles.schemas import StudyDay

DAY_NAMES: dict[StudyDay, str] = {
    "mon": "Monday",
    "tue": "Tuesday",
    "wed": "Wednesday",
    "thu": "Thursday",
    "fri": "Friday",
    "sat": "Saturday",
    "sun": "Sunday",
}

# How students name courses in a chat. Courses missing here are matched by their full name.
COURSE_ALIASES: dict[str, str] = {
    "Python Programming": r"python",
    "Databases": r"databases?|sql|\bdb\b|normali[sz]ation",
    "Web Development": r"web|html|css|javascript|react",
    "Algorithms and Data Structures": r"algorithms?|data structures?|leetcode|graphs?",
    "Object-Oriented Programming": r"\boop\b|object[- ]oriented|java\b",
    "Operating Systems": r"operating systems?|\bos\b|linux|deadlocks?",
    "Computer Networks": r"networks?|networking|tcp|routing",
    "Calculus I": r"calculus|integrals?|derivatives?|limits?",
    "Discrete Mathematics": r"discrete|proofs?|induction|combinatorics",
    "Probability and Statistics": r"probability|statistics|stats",
    "Linear Algebra": r"linear algebra|matri(?:x|ces)|eigen\w*",
}

_GREETING = re.compile(r"\b(hi|hey|hello|привет|салем|сәлем|здравствуй\w*)\b", re.IGNORECASE)
_THANKS = re.compile(r"\b(thanks?|thank you|thx|спасибо|рахмет)\b", re.IGNORECASE)
_BYE = re.compile(r"\b(bye|see you|пока|до встречи)\b", re.IGNORECASE)
_INVITE = re.compile(
    r"\b(study|prepare|practi[cs]e|revise|work)\b.*\btogether\b|\bwould you like\b|"
    r"\bwant to (study|prepare|practi[cs]e|meet)\b|\blet'?s (study|prepare|practi[cs]e|meet)\b|"
    r"давай|хочешь|вместе",
    re.IGNORECASE,
)
_MATERIALS = re.compile(
    r"\b(notes?|slides?|materials?|past (papers?|exams?)|cheat ?sheet|summary|"
    r"конспект\w*|материал\w*)\b",
    re.IGNORECASE,
)
_SCHEDULE = re.compile(
    r"\b(when|time|today|tomorrow|schedule|meet|available|free|"
    r"когда|время|завтра|сегодня|встрет\w*)\b",
    re.IGNORECASE,
)
_HELP = re.compile(
    r"\b(help|explain|understand|how|question|stuck|помоги\w*|объясни\w*|как|вопрос)\b",
    re.IGNORECASE,
)

_SMALL_TALK = (
    "Good idea! {style}.",
    "Agreed. Let's make a short plan of the topics first so we don't waste time.",
    "Makes sense. I'll review my lecture notes and we can compare.",
    "Nice, that's exactly what I wanted to go through too.",
)


def _pick(options: tuple[str, ...], seed: int) -> str:
    return options[seed % len(options)]


def _course_pattern(course: str) -> re.Pattern[str]:
    return re.compile(COURSE_ALIASES.get(course, re.escape(course)), re.IGNORECASE)


def mentioned_course(text: str, courses: tuple[str, ...] | list[str]) -> str | None:
    """The first of `courses` the message talks about."""
    return next((course for course in courses if _course_pattern(course).search(text)), None)


def availability(persona: Persona) -> str:
    """'Monday, Wednesday and Friday after 18:00'."""
    days = [DAY_NAMES[day] for day in persona.study_days]
    listed = f"{', '.join(days[:-1])} and {days[-1]}" if len(days) > 1 else days[0]
    hours = " or ".join(TIME_HOURS[time] for time in persona.study_times)
    return f"{listed} {hours}" if hours else listed


def _first_slot(persona: Persona) -> str:
    """'Wednesday after 18:00': one concrete suggestion."""
    day = DAY_NAMES[persona.study_days[0]]
    return f"{day} {TIME_HOURS[persona.study_times[0]]}" if persona.study_times else day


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

    mine = mentioned_course(text, persona.courses)
    other = mentioned_course(text, [c for c in COURSE_ALIASES if c not in persona.courses])
    if other and not mine:
        own = ", ".join(persona.courses[:2])
        return (
            f"Sorry, I don't take {other} this term, so I wouldn't be much help there. "
            f"I'd be glad to study {own} together though!"
        )
    if _INVITE.search(text):
        topic = f" {mine}" if mine else ""
        return (
            f"Hey! Sure, that sounds great. I'm available on {_first_slot(persona)}. "
            f"Shall we start with{topic or ' the topics from the last lecture'}?"
        )
    if _MATERIALS.search(text):
        course = mine or persona.courses[0]
        return (
            f"I have my notes and last year's questions for {course}. "
            "I'll bring them to our session, and we can go through them together."
        )
    if _SCHEDULE.search(text):
        return (
            f"I'm usually free on {availability(persona)}. Use “Plan session” above the chat "
            "and pick a time that works for you."
        )
    if mine:
        return (
            f"{mine} is one of my courses this term! What topic is giving you trouble? "
            f"{persona.style}."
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


def session_declined(persona: Persona, day: StudyDay) -> str:
    return (
        f"Sorry, I can't make it on {DAY_NAMES[day]}. I'm usually free on "
        f"{availability(persona)}. Could you propose another time?"
    )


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


def join_request(persona: Persona, course: str | None) -> str:
    topic = f" for {course}" if course else ""
    return f"Hi! I'm {persona.first_name}, I'd love to prepare{topic} with your group."


def joined_group(persona: Persona, course: str | None) -> str:
    topic = f"{course} " if course else ""
    return (
        f"Thanks for adding me! Happy to work on {topic}together. "
        f"I'm usually free on {availability(persona)}."
    )
