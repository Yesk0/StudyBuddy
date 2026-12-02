"""profile details; server-run students without sign-in credentials

Adds optional profile fields (time of day, interests, study style) and removes the password
and the email confirmation from students run by the server: nobody signs in as them.

Revision ID: 5d7e9a3b2c41
Revises: 8b4e2f6a1c90
Create Date: 2026-12-04 10:00:00.000000

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = '5d7e9a3b2c41'
down_revision: str | None = '8b4e2f6a1c90'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# Not a valid hash for any algorithm, so no password can ever match it.
NO_PASSWORD = '!'


def upgrade() -> None:
    op.add_column(
        'profiles', sa.Column('study_times', sa.JSON(), server_default='[]', nullable=False)
    )
    op.add_column('profiles', sa.Column('about', sa.Text(), server_default='', nullable=False))
    op.add_column(
        'profiles',
        sa.Column('study_style', sa.String(length=200), server_default='', nullable=False),
    )
    op.execute(
        sa.text(
            'UPDATE users SET password_hash = :hash, email_verified_at = NULL WHERE is_bot'
        ).bindparams(hash=NO_PASSWORD)
    )


def downgrade() -> None:
    op.drop_column('profiles', 'study_style')
    op.drop_column('profiles', 'about')
    op.drop_column('profiles', 'study_times')
