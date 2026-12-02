"""personal study sessions

Revision ID: 8b4e2f6a1c90
Revises: 3f1a9c2d7b10
Create Date: 2026-12-03 10:00:00.000000

"""
from collections.abc import Sequence

from alembic import op


revision: str = '8b4e2f6a1c90'
down_revision: str | None = '3f1a9c2d7b10'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint(op.f('ck_study_sessions_one_owner'), 'study_sessions', type_='check')
    op.create_check_constraint(
        op.f('ck_study_sessions_at_most_one_owner'),
        'study_sessions',
        'connection_id IS NULL OR group_id IS NULL',
    )


def downgrade() -> None:
    op.execute('DELETE FROM study_sessions WHERE connection_id IS NULL AND group_id IS NULL')
    op.drop_constraint(
        op.f('ck_study_sessions_at_most_one_owner'), 'study_sessions', type_='check'
    )
    op.create_check_constraint(
        op.f('ck_study_sessions_one_owner'),
        'study_sessions',
        '(connection_id IS NULL) <> (group_id IS NULL)',
    )
