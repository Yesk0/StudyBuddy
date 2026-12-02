"""Demo students and the content they start with. Pure data, no logic."""

from dataclasses import dataclass, field

from app.modules.profiles.schemas import StudyDay, StudyFormat

BOT_EMAIL_DOMAIN = "bots.studybuddy.demo"


@dataclass(frozen=True)
class Persona:
    key: str
    full_name: str
    major: str
    year_of_study: int
    courses: tuple[str, ...]
    study_format: StudyFormat
    study_days: tuple[StudyDay, ...]
    # How this student likes to study; used in chat replies.
    style: str
    university: str = "KBTU"

    @property
    def email(self) -> str:
        return f"{self.key}@{BOT_EMAIL_DOMAIN}"

    @property
    def first_name(self) -> str:
        return self.full_name.split()[0]


@dataclass(frozen=True)
class SeedGroup:
    owner: str
    members: tuple[str, ...]
    name: str
    course: str
    description: str
    max_members: int
    chat: tuple[tuple[str, str], ...] = field(default=())


@dataclass(frozen=True)
class SeedPost:
    author: str
    title: str
    body: str
    course: str | None
    comments: tuple[tuple[str, str], ...] = field(default=())


PERSONAS: tuple[Persona, ...] = (
    Persona(
        "aigerim",
        "Aigerim Sarsenbayeva",
        "Computer Science",
        2,
        ("Databases", "Algorithms and Data Structures", "Calculus II"),
        "either",
        ("mon", "wed", "fri"),
        "I like solving past exam papers together and explaining things out loud",
    ),
    Persona(
        "daniyar",
        "Daniyar Akhmetov",
        "Software Engineering",
        2,
        ("Object-Oriented Programming", "Databases", "Web Development"),
        "online",
        ("tue", "thu", "sat"),
        "I prefer short focused online calls with a shared screen",
    ),
    Persona(
        "madina",
        "Madina Nurlanovna",
        "Information Systems",
        1,
        ("Calculus I", "Discrete Mathematics", "Introduction to Programming"),
        "in_person",
        ("mon", "tue", "thu"),
        "I usually study in the library on the 3rd floor",
    ),
    Persona(
        "arman",
        "Arman Bekov",
        "Computer Science",
        3,
        ("Operating Systems", "Computer Networks", "Algorithms and Data Structures"),
        "either",
        ("wed", "thu", "sun"),
        "I like to split topics and then teach each other",
    ),
    Persona(
        "dana",
        "Dana Seitkali",
        "Data Science",
        3,
        ("Probability and Statistics", "Machine Learning", "Linear Algebra"),
        "online",
        ("mon", "wed", "sat"),
        "I make summary notes and flashcards before every exam",
    ),
    Persona(
        "alikhan",
        "Alikhan Zhunusov",
        "Software Engineering",
        1,
        ("Calculus I", "Introduction to Programming", "Physics I"),
        "in_person",
        ("tue", "fri", "sat"),
        "I learn best by solving lots of practice problems",
    ),
    Persona(
        "kamila",
        "Kamila Tursynova",
        "Information Systems",
        2,
        ("Databases", "Web Development", "Probability and Statistics"),
        "either",
        ("tue", "wed", "fri"),
        "I like building small projects to understand the theory",
    ),
    Persona(
        "timur",
        "Timur Ospanov",
        "Computer Science",
        4,
        ("Machine Learning", "Computer Networks", "Linear Algebra"),
        "online",
        ("thu", "fri", "sun"),
        "I'm happy to help younger students and review code",
    ),
    Persona(
        "zhanel",
        "Zhanel Kassymova",
        "Mathematics",
        2,
        ("Linear Algebra", "Calculus II", "Discrete Mathematics"),
        "in_person",
        ("mon", "thu", "sat"),
        "I like whiteboard sessions where everyone solves a problem in turn",
    ),
    Persona(
        "nursultan",
        "Nursultan Abenov",
        "Software Engineering",
        3,
        ("Object-Oriented Programming", "Operating Systems", "Algorithms and Data Structures"),
        "either",
        ("mon", "tue", "sun"),
        "I prefer pomodoro sessions: 25 minutes of work, 5 minutes of break",
    ),
)

GROUPS: tuple[SeedGroup, ...] = (
    SeedGroup(
        owner="aigerim",
        members=("kamila",),
        name="Database midterm squad",
        course="Databases",
        description="SQL practice, normalization and past midterms. Mondays and Fridays.",
        max_members=4,
        chat=(
            ("aigerim", "Hi! Let's start with joins and subqueries this week."),
            ("kamila", "Sounds good. I'll bring the 2025 midterm questions."),
        ),
    ),
    SeedGroup(
        owner="arman",
        members=("nursultan",),
        name="Algorithms grind",
        course="Algorithms and Data Structures",
        description="Two LeetCode-style problems per meeting, then we discuss solutions.",
        max_members=4,
        chat=(
            ("arman", "Today: graphs. BFS, DFS and Dijkstra."),
            ("nursultan", "I'll prepare a problem on topological sort."),
        ),
    ),
    SeedGroup(
        owner="madina",
        members=("alikhan",),
        name="Calculus I in the library",
        course="Calculus I",
        description="We meet in the library and go through limits, derivatives and integrals.",
        max_members=3,
        chat=(("madina", "Room 312 is free on Tuesday after 15:00."),),
    ),
    SeedGroup(
        owner="dana",
        members=("timur",),
        name="ML & Stats study circle",
        course="Machine Learning",
        description="Reading lecture notes together and solving homework step by step.",
        max_members=4,
    ),
)

POSTS: tuple[SeedPost, ...] = (
    SeedPost(
        author="aigerim",
        title="Looking for someone to prepare for the Database midterm",
        body=(
            "The midterm is in two weeks. I want to go through normalization, ER diagrams "
            "and SQL queries. I'm free on Monday, Wednesday and Friday after classes."
        ),
        course="Databases",
        comments=(("kamila", "Count me in! I also need practice with normal forms."),),
    ),
    SeedPost(
        author="alikhan",
        title="Calculus I: who understands integration by parts?",
        body=(
            "I keep mixing up which part should be u and which dv. "
            "Can someone explain it with a couple of examples?"
        ),
        course="Calculus I",
        comments=(
            (
                "zhanel",
                "Use LIATE: log, inverse trig, algebraic, trig, exponential — pick u first.",
            ),
            ("madina", "We cover this in our Calculus group on Tuesday, join us!"),
        ),
    ),
    SeedPost(
        author="timur",
        title="Free code review for OOP projects",
        body=(
            "I'm a 4th year student. If you want feedback on your OOP or Web Development "
            "project before the deadline, leave a comment and I'll take a look."
        ),
        course=None,
        comments=(("daniyar", "Thanks Timur, I'll send you my Spring Boot project."),),
    ),
    SeedPost(
        author="dana",
        title="Probability and Statistics cheat sheet",
        body=(
            "I made a one-page summary of distributions and formulas for the final. "
            "Happy to share it and go through it together online on Saturday."
        ),
        course="Probability and Statistics",
    ),
)
