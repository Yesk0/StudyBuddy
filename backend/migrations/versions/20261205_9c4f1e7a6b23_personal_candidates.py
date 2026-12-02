"""personal study-partner candidates adapted to each student

Revision ID: 9c4f1e7a6b23
Revises: 5d7e9a3b2c41
Create Date: 2026-12-05 10:00:00.000000

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = '9c4f1e7a6b23'
down_revision: str | None = '5d7e9a3b2c41'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column('users', sa.Column('bot_owner_id', sa.Integer(), nullable=True))
    op.add_column('users', sa.Column('bot_slot', sa.SmallInteger(), nullable=True))
    op.create_foreign_key(
        op.f('fk_users_bot_owner_id_users'), 'users', 'users', ['bot_owner_id'], ['id'],
        ondelete='CASCADE',
    )
    op.create_index(op.f('ix_users_bot_owner_id'), 'users', ['bot_owner_id'])
    op.create_unique_constraint('uq_users_bot_owner_slot', 'users', ['bot_owner_id', 'bot_slot'])


def downgrade() -> None:
    # Personal candidates have no meaning without the columns; remove them with their data.
    op.execute('DELETE FROM users WHERE bot_owner_id IS NOT NULL')
    op.drop_constraint('uq_users_bot_owner_slot', 'users', type_='unique')
    op.drop_index(op.f('ix_users_bot_owner_id'), table_name='users')
    op.drop_constraint(op.f('fk_users_bot_owner_id_users'), 'users', type_='foreignkey')
    op.drop_column('users', 'bot_slot')
    op.drop_column('users', 'bot_owner_id')
