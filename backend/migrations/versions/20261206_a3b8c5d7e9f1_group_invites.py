"""group invitations

Revision ID: a3b8c5d7e9f1
Revises: 9c4f1e7a6b23
Create Date: 2026-12-06 10:00:00.000000

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = 'a3b8c5d7e9f1'
down_revision: str | None = '9c4f1e7a6b23'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        'group_invites',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('group_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('invited_by_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(length=16), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('responded_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['group_id'], ['study_groups.id'], name=op.f('fk_group_invites_group_id_study_groups'), ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_group_invites_user_id_users'), ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['invited_by_id'], ['users.id'], name=op.f('fk_group_invites_invited_by_id_users'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_group_invites')),
    )
    op.create_index(op.f('ix_group_invites_group_id'), 'group_invites', ['group_id'])
    op.create_index(op.f('ix_group_invites_user_id'), 'group_invites', ['user_id'])
    op.create_index(
        'uq_group_invites_open', 'group_invites', ['group_id', 'user_id'], unique=True,
        postgresql_where=sa.text("status = 'pending'"),
    )


def downgrade() -> None:
    op.drop_index('uq_group_invites_open', table_name='group_invites')
    op.drop_index(op.f('ix_group_invites_user_id'), table_name='group_invites')
    op.drop_index(op.f('ix_group_invites_group_id'), table_name='group_invites')
    op.drop_table('group_invites')
