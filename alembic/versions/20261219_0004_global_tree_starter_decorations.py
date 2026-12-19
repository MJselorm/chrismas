"""Add a fuller set of clearly labeled starter wishes to the shared tree.

Revision ID: 20261219_0004
Revises: 20261219_0003
Create Date: 2026-12-19
"""

from typing import Sequence, Union

from alembic import op

revision: str = "20261219_0004"
down_revision: Union[str, None] = "20261219_0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        WITH row_definitions(row_number, row_y, half_width, slot_count) AS (
          VALUES
            (1, 18.0::numeric, 3.5::numeric, 2),
            (2, 22.5::numeric, 6.5::numeric, 4),
            (3, 27.0::numeric, 9.5::numeric, 6),
            (4, 31.5::numeric, 12.2::numeric, 8),
            (5, 36.0::numeric, 14.8::numeric, 10),
            (6, 40.5::numeric, 17.5::numeric, 12),
            (7, 45.0::numeric, 20.0::numeric, 14),
            (8, 49.5::numeric, 22.4::numeric, 15),
            (9, 54.0::numeric, 24.8::numeric, 17),
            (10, 58.5::numeric, 27.2::numeric, 19),
            (11, 63.0::numeric, 29.5::numeric, 20),
            (12, 67.5::numeric, 31.8::numeric, 22),
            (13, 72.0::numeric, 34.0::numeric, 23),
            (14, 76.5::numeric, 35.8::numeric, 25),
            (15, 80.5::numeric, 34.5::numeric, 21)
        ),
        canopy_slots AS (
          SELECT
            COALESCE(
              sum(slot_count) OVER (
                ORDER BY row_number
                ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
              ),
              0
            ) + col - 1 AS slot_index,
            round(
              50 - half_width
                + (col - 1)::numeric / (slot_count - 1) * half_width * 2,
              2
            ) AS pos_x,
            round(
              row_y + (((col - 1 + row_number - 1) % 3) - 1) * 0.55,
              2
            ) AS pos_y
          FROM row_definitions
          CROSS JOIN LATERAL generate_series(1, slot_count) AS columns(col)
        ),
        open_canopy_slots AS (
          SELECT s.*
          FROM canopy_slots s
          WHERE NOT EXISTS (
            SELECT 1
            FROM global_tree_contributions existing
            WHERE existing.slot_index = s.slot_index
          )
          ORDER BY (s.slot_index * 73) % 218
          LIMIT 65
        ),
        numbered_starters AS (
          SELECT
            row_number() OVER (ORDER BY slot_index) AS starter_number,
            slot_index,
            pos_x,
            pos_y
          FROM open_canopy_slots
        ),
        starter_content AS (
          SELECT
            n.*,
            (ARRAY[
              'A joyful visitor', 'A winter wanderer', 'A kind neighbor',
              'A grateful friend', 'A cheerful family', 'A hopeful heart',
              'A cozy-home visitor', 'A tree-side friend', 'A little optimist',
              'A holiday dreamer', 'A thoughtful neighbor', 'A bright spirit',
              'A season-of-kindness fan'
            ])[((starter_number - 1) % 13 + 1)::integer] AS display_name,
            (ARRAY[
              'Wishing everyone a gentle day, a warm welcome, and a little reason to smile.',
              'May the new year bring more time together and more kindness for everyone.',
              'Sending a little light to anyone who could use a hopeful moment today.',
              'Grateful for friends who feel like family and family who feel like friends.',
              'Here is to shared meals, familiar songs, and laughter that lasts all evening.',
              'May every person find a safe place to rest and someone who cares.',
              'My wish is for good health, kind words, and brighter days ahead.',
              'Remember to celebrate the small wins; they are part of the good stuff.',
              'May generosity travel farther than we ever expect it to.',
              'Wishing peace to every home and a warm welcome to every guest.',
              'A little gratitude can make an ordinary moment feel like a gift.',
              'May we make more room for patience, play, and people we love.',
              'Sending cheerful thoughts from this little corner of the tree.',
              'Hope you find something lovely to remember from this season.',
              'May next year be full of fresh starts and supportive friends.',
              'A wish for cozy evenings, bright mornings, and good company.',
              'May every act of kindness come back around when it is needed.',
              'Here is to helping one another and making the world feel smaller.',
              'Wishing you courage for the hard days and joy for the easy ones.',
              'May there always be room for one more chair at the table.'
            ])[((starter_number - 1) % 20 + 1)::integer] AS message,
            (ARRAY[
              'ornament', 'light', 'star', 'bell', 'snowflake', 'ribbon'
            ])[((starter_number - 1) % 6 + 1)::integer] AS decoration_type,
            (ARRAY[
              '#b13e42', '#d1a758', '#f4d786', '#2d6a4f',
              '#2a9d8f', '#7ca8bd', '#d9ebf2', '#d64550'
            ])[((starter_number - 1) % 8 + 1)::integer] AS decoration_color
          FROM numbered_starters n
        )
        INSERT INTO global_tree_contributions (
          id, contributor_guest_id, slot_index, pos_x, pos_y,
          display_name, message, memory_type, decoration_type,
          decoration_color, image_url, is_anonymous, moderation_status,
          report_count, created_at
        )
        SELECT
          ('30000000-0000-4000-8000-' || lpad(starter_number::text, 12, '0'))::uuid,
          NULL,
          slot_index,
          pos_x,
          pos_y,
          display_name || ' #' || lpad(starter_number::text, 2, '0'),
          message,
          'wish',
          decoration_type,
          decoration_color,
          NULL,
          false,
          'visible',
          0,
          now()
        FROM starter_content
        ON CONFLICT (slot_index) DO NOTHING
        """
    )


def downgrade() -> None:
    op.execute(
        """
        DELETE FROM global_tree_contributions
        WHERE id >= '30000000-0000-4000-8000-000000000001'
          AND id <= '30000000-0000-4000-8000-000000000065'
        """
    )
