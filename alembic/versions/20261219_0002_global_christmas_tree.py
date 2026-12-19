"""Add Global Christmas Tree contributions and reports tables.

Revision ID: 20261219_0002
Revises: 20261219_0001
Create Date: 2026-12-19
"""

from typing import Sequence, Union

from alembic import op

revision: str = "20261219_0002"
down_revision: Union[str, None] = "20261219_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE global_tree_contributions (
          id UUID PRIMARY KEY,
          contributor_guest_id UUID REFERENCES guest_profiles(id) ON DELETE SET NULL,
          slot_index INTEGER NOT NULL UNIQUE CHECK (slot_index >= 0),
          pos_x DOUBLE PRECISION NOT NULL,
          pos_y DOUBLE PRECISION NOT NULL,
          display_name TEXT NOT NULL,
          message TEXT NOT NULL CHECK (char_length(message) BETWEEN 2 AND 500),
          memory_type TEXT NOT NULL DEFAULT 'wish'
            CHECK (memory_type IN ('wish', 'message', 'memory', 'photo', 'appreciation', 'resolution')),
          decoration_type TEXT NOT NULL DEFAULT 'ornament'
            CHECK (decoration_type IN ('ornament', 'light', 'star', 'bell', 'snowflake', 'gift', 'ribbon')),
          decoration_color TEXT NOT NULL DEFAULT '#b13e42',
          image_url TEXT,
          is_anonymous BOOLEAN NOT NULL DEFAULT false,
          moderation_status TEXT NOT NULL DEFAULT 'visible'
            CHECK (moderation_status IN ('visible', 'flagged', 'hidden', 'removed')),
          report_count INTEGER NOT NULL DEFAULT 0 CHECK (report_count >= 0),
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
        """
    )

    op.execute(
        """
        CREATE INDEX idx_global_tree_contrib_guest
          ON global_tree_contributions (contributor_guest_id)
        """
    )
    op.execute(
        """
        CREATE INDEX idx_global_tree_contrib_status
          ON global_tree_contributions (moderation_status, created_at DESC)
        """
    )
    op.execute(
        """
        CREATE INDEX idx_global_tree_contrib_decoration
          ON global_tree_contributions (decoration_type)
        """
    )

    op.execute(
        """
        CREATE TABLE global_tree_reports (
          id UUID PRIMARY KEY,
          contribution_id UUID NOT NULL REFERENCES global_tree_contributions(id) ON DELETE CASCADE,
          reporter_guest_id UUID REFERENCES guest_profiles(id) ON DELETE SET NULL,
          reason TEXT NOT NULL,
          details TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'open'
            CHECK (status IN ('open', 'resolved', 'dismissed')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          UNIQUE (contribution_id, reporter_guest_id)
        )
        """
    )

    op.execute(
        """
        CREATE INDEX idx_global_tree_reports_contribution
          ON global_tree_reports (contribution_id)
        """
    )
    op.execute(
        """
        CREATE INDEX idx_global_tree_reports_status
          ON global_tree_reports (status, created_at DESC)
        """
    )

    # Seed welcoming initial community wishes across the shared tree.
    # All future visitor submissions persist alongside these rows in Neon Postgres.
    op.execute(
        """
        INSERT INTO global_tree_contributions (
          id, contributor_guest_id, slot_index, pos_x, pos_y,
          display_name, message, memory_type, decoration_type,
          decoration_color, image_url, is_anonymous, moderation_status
        ) VALUES
        (
          '10000000-0000-4000-8000-000000000001', NULL, 0, 46.5, 17.45,
          'Maya from Toronto',
          'Wishing peace, warm homes, and a reason to smile for every single stranger reading this.',
          'wish', 'star', '#f4d786', NULL, false, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000002', NULL, 4, 52.17, 21.95,
          'Sam & Priya',
          'Thank you to every nurse, carer, and night-shift worker keeping our towns safe this December.',
          'appreciation', 'bell', '#d8b15b', NULL, false, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000003', NULL, 15, 48.26, 30.95,
          'Anonymous friend',
          'Hope this new year is gentler on anyone who had a heavy one.',
          'wish', 'snowflake', '#d9ebf2', NULL, true, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000004', NULL, 24, 48.36, 36.55,
          'Elena, Lisbon',
          'Hanging a bright bulb for my grandparents who always left an extra chair by the hearth.',
          'memory', 'light', '#ffe6a3', NULL, false, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000005', NULL, 38, 57.95, 40.5,
          'Oliver, Bristol',
          'My resolution for 2027: listen more closely, call friends sooner, and bake extra cinnamon rolls.',
          'resolution', 'ornament', '#b13e42', NULL, false, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000006', NULL, 51, 57.69, 44.45,
          'Amara',
          'Grateful for the kind neighbour who surprised our kids with storybooks during the snowstorm.',
          'appreciation', 'ribbon', '#d64550', NULL, false, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000007', NULL, 67, 62.8, 48.95,
          'Kofi, Accra',
          'Sending warm Christmas light across the oceans to everyone gathering around this tree!',
          'message', 'star', '#ffd15c', NULL, false, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000008', NULL, 83, 62.4, 54.55,
          'Chloe & Ben',
          'Warm feet, slow mornings, and fresh pine needles on the carpet — our favourite season.',
          'photo', 'ornament', '#2a9d8f',
          'https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=900&q=85',
          false, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000009', NULL, 99, 56.04, 59.05,
          'Anonymous friend',
          'You made it through this year. Be proud of how quietly brave you were.',
          'message', 'light', '#fff1bd', NULL, true, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000010', NULL, 118, 54.66, 62.45,
          'Hana, Osaka',
          'May every table have laughter and every quiet evening feel comforting.',
          'wish', 'snowflake', '#ffffff', NULL, false, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000011', NULL, 137, 48.49, 66.95,
          'David, Manchester',
          'Never underestimate a hot mug of tea shared on a freezing afternoon.',
          'memory', 'bell', '#e9c46a', NULL, false, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000012', NULL, 156, 37.64, 72.0,
          'Nadia',
          'Wishing curiosity, safety, and bright futures for every child heading back to school in January.',
          'wish', 'ornament', '#7ca8bd', NULL, false, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000013', NULL, 220, 28.0, 88.2,
          'The Patel Family',
          'Leaving a wrapped gift of gratitude for all the volunteers behind Wish Bridge.',
          'appreciation', 'gift', '#b13e42', NULL, false, 'visible'
        ),
        (
          '10000000-0000-4000-8000-000000000014', NULL, 225, 60.0, 88.2,
          'Leo',
          'My gift to the world next year: plant three trees and share my books.',
          'resolution', 'gift', '#2d6a4f', NULL, false, 'visible'
        )
        """
    )


def downgrade() -> None:
    op.execute("DROP TABLE global_tree_reports")
    op.execute("DROP TABLE global_tree_contributions")
