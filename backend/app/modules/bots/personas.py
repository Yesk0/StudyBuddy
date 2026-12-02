"""Virtual KBTU students run by the server, and the content they start with. Pure data.

Keys are stable identifiers: the email address of each account is derived from them, so
renaming a key would create a new student instead of updating the existing one.
"""

from dataclasses import dataclass, field

from app.modules.profiles.schemas import StudyDay, StudyFormat, StudyTime

# Internal addresses; no mailbox exists and no email is ever sent to them.
BOT_EMAIL_DOMAIN = "bots.studybuddy.demo"

# Hours that go with each time of day, for chat replies.
TIME_HOURS: dict[StudyTime, str] = {
    "morning": "from 9:00 to 12:00",
    "afternoon": "from 13:00 to 17:00",
    "evening": "after 18:00",
}


@dataclass(frozen=True)
class Persona:
    key: str
    full_name: str
    major: str
    year_of_study: int
    courses: tuple[str, ...]
    study_format: StudyFormat
    study_days: tuple[StudyDay, ...]
    study_times: tuple[StudyTime, ...]
    # Interests, shown on the profile.
    about: str
    # How this student likes to study; shown on the profile and used in chat replies.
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
        key="aigerim",
        full_name="Aigerim Sarsenbayeva",
        major="Information Systems",
        year_of_study=3,
        courses=("Databases", "Web Development", "Algorithms and Data Structures"),
        study_format="either",
        study_days=("mon", "wed", "fri"),
        study_times=("evening",),
        about="Backend development and SQL tuning; I volunteer at the KBTU IT club.",
        style="I like solving past exam papers together and explaining things out loud",
    ),
    Persona(
        key="daniyar",
        full_name="Daniyar Akhmetov",
        major="Software Engineering",
        year_of_study=2,
        courses=("Python Programming", "Object-Oriented Programming", "Databases"),
        study_format="online",
        study_days=("tue", "thu", "sat"),
        study_times=("afternoon", "evening"),
        about="Building a Telegram bot in Python and learning Django on the side.",
        style="I prefer short focused online calls with a shared screen",
    ),
    Persona(
        key="madina",
        full_name="Madina Nurlanovna",
        major="Computer Science",
        year_of_study=1,
        courses=("Calculus I", "Discrete Mathematics", "Python Programming"),
        study_format="in_person",
        study_days=("mon", "tue", "thu"),
        study_times=("morning", "afternoon"),
        about="Olympiad maths background; I enjoy proofs, puzzles and chess.",
        style="I usually study in the library on the 3rd floor with a whiteboard",
    ),
    Persona(
        key="arman",
        full_name="Arman Bekov",
        major="Computer Science",
        year_of_study=3,
        courses=("Algorithms and Data Structures", "Operating Systems", "Computer Networks"),
        study_format="either",
        study_days=("wed", "thu", "sun"),
        study_times=("evening",),
        about="Competitive programming on Codeforces and a bit of Linux tinkering.",
        style="I like to split the topics and then teach each other",
    ),
    Persona(
        key="dana",
        full_name="Dana Seitkali",
        major="Applied Mathematics",
        year_of_study=2,
        courses=("Probability and Statistics", "Linear Algebra", "Discrete Mathematics"),
        study_format="online",
        study_days=("mon", "wed", "sat"),
        study_times=("morning",),
        about="Data visualisation and Kaggle notebooks; I run a small study Telegram channel.",
        style="I make summary notes and flashcards before every exam",
    ),
)

GROUPS: tuple[SeedGroup, ...] = (
    SeedGroup(
        owner="aigerim",
        members=("daniyar",),
        name="Database midterm squad",
        course="Databases",
        description="SQL practice, normalization and past midterms. Mondays and Fridays.",
        max_members=4,
        chat=(
            ("aigerim", "Hi! Let's start with joins and subqueries this week."),
            ("daniyar", "Sounds good. I'll bring the 2025 midterm questions."),
        ),
    ),
    SeedGroup(
        owner="arman",
        members=("aigerim",),
        name="Algorithms grind",
        course="Algorithms and Data Structures",
        description="Two problems per meeting, then we discuss the solutions together.",
        max_members=4,
        chat=(
            ("arman", "Today: graphs. BFS, DFS and Dijkstra."),
            ("aigerim", "I'll prepare a problem on topological sort."),
        ),
    ),
    SeedGroup(
        owner="madina",
        members=("dana",),
        name="Discrete maths proofs club",
        course="Discrete Mathematics",
        description="Induction, combinatorics and graph proofs, one problem set per week.",
        max_members=3,
        chat=(("madina", "Room 312 is free on Monday morning, let's meet there."),),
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
        comments=(("daniyar", "Count me in! I also need practice with normal forms."),),
    ),
    SeedPost(
        author="madina",
        title="Python: when should I use a tuple instead of a list?",
        body=(
            "Our lab asks to justify every data structure. I understand that tuples are "
            "immutable, but when does it actually matter in practice?"
        ),
        course="Python Programming",
        comments=(
            (
                "daniyar",
                "Use tuples for fixed records and dictionary keys; lists for collections "
                "that grow. Happy to show examples on a call.",
            ),
        ),
    ),
    SeedPost(
        author="arman",
        title="Operating Systems: deadlock conditions in one picture",
        body=(
            "I drew the four Coffman conditions with examples from our labs. "
            "Comment if you want the file before the quiz."
        ),
        course="Operating Systems",
        comments=(("aigerim", "Yes please! Circular wait always confuses me."),),
    ),
    SeedPost(
        author="dana",
        title="Probability and Statistics cheat sheet",
        body=(
            "I made a one-page summary of distributions and formulas for the final. "
            "Happy to share it and go through it together online on Saturday."
        ),
        course="Probability and Statistics",
        comments=(("madina", "This is great, the Bayes part is exactly what I needed."),),
    ),
)


# --- Personal study-partner candidates ------------------------------------------------------
#
# Every real student gets five candidates of their own, one of each type below. Their courses,
# days and format are adapted to that student (see adaptation.py); names, majors and manners
# come from here. Names differ from the community students above, so lists never show twins.


@dataclass(frozen=True)
class CandidateType:
    slot: int
    # Target range of the regular matching score; reached by choosing what to share.
    score_range: tuple[int, int] | None
    names: tuple[str, ...]
    # None: the same major and year as the student (the best fit studies the same thing).
    major: str | None
    year_offset: int
    about: str
    style: str


CANDIDATE_TYPES: tuple[CandidateType, ...] = (
    CandidateType(
        slot=1,
        score_range=(85, 100),
        names=("Aliya Mukhametova", "Nurlan Seitkazy", "Kamila Zhakupova", "Yerlan Abdrakhmanov"),
        major=None,
        year_offset=0,
        about="Keeps a steady weekly study rhythm and runs the course group chat.",
        style="I like to agree on a short plan for every session and stick to it",
    ),
    CandidateType(
        slot=2,
        score_range=(70, 85),
        names=("Timur Bekzhanov", "Asel Nurpeisova", "Sanzhar Omarov", "Dariga Ismailova"),
        major="Software Engineering",
        year_offset=1,
        about="Hackathons, side projects on GitHub and a lot of coffee.",
        style="Short focused sessions with a shared screen work best for me",
    ),
    CandidateType(
        slot=3,
        score_range=(45, 70),
        names=("Zhanel Kassymova", "Bekzat Tulegenov", "Ainur Sadykova", "Miras Akhmediyarov"),
        major="Information Systems",
        year_offset=0,
        about="Debate club member; enjoys explaining theory with real examples.",
        style="I prefer whiteboard sessions in the library where we take turns solving problems",
    ),
    CandidateType(
        slot=4,
        score_range=(25, 50),
        names=("Yerasyl Nurtay", "Togzhan Baimukhanova", "Alikhan Zhunusov", "Saule Kenzhebekova"),
        major="Applied Mathematics",
        year_offset=-1,
        about="Into data visualisation and chess; tutors first-year students.",
        style="I make summary notes and flashcards and like to quiz each other",
    ),
    CandidateType(
        slot=5,
        # Shares no course on purpose, so matching never lists them (the project's rule).
        score_range=None,
        names=("Nursultan Abenov", "Aruzhan Tokhtarova", "Dias Karimov", "Inkar Amanova"),
        major="Economics",
        year_offset=1,
        about="Finance club, case championships and a little bit of photography.",
        style="I learn best by teaching: give me a topic and I'll prepare a mini lecture",
    ),
)

# Courses a candidate may take besides the shared ones, when the student doesn't take them.
FILLER_COURSES: tuple[str, ...] = (
    "Physics I",
    "English for Academic Purposes",
    "History of Kazakhstan",
    "Computer Networks",
    "Operating Systems",
    "Probability and Statistics",
    "Web Development",
    "Discrete Mathematics",
    "Linear Algebra",
    "Philosophy",
    "Microeconomics",
    "Technical Writing",
)
