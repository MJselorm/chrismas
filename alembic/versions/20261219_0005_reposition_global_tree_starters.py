"""Move starter wishes onto valid, visible Global Tree positions.

Revision ID: 20261219_0005
Revises: 20261219_0004
Create Date: 2026-12-19
"""

from typing import Sequence, Union

from alembic import op

revision: str = "20261219_0005"
down_revision: Union[str, None] = "20261219_0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE global_tree_contributions
        SET slot_index = slot_index + 100000
        WHERE id >= '30000000-0000-4000-8000-000000000001'
          AND id <= '30000000-0000-4000-8000-000000000065'
        """
    )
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
        row_bases AS (
          SELECT
            row_number,
            row_y,
            half_width,
            slot_count,
            COALESCE(
              sum(slot_count) OVER (
                ORDER BY row_number
                ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
              ),
              0
            ) AS base_index
          FROM row_definitions
        ),
        canopy_slots AS (
          SELECT
            base_index + col - 1 AS slot_index,
            round(
              50 - half_width
                + (col - 1)::numeric / (slot_count - 1) * half_width * 2,
              2
            ) AS pos_x,
            round(
              row_y + (((col - 1 + row_number - 1) % 3) - 1) * 0.55,
              2
            ) AS pos_y
          FROM row_bases
          CROSS JOIN LATERAL generate_series(1, slot_count) AS columns(col)
        ),
        free_slots AS (
          SELECT s.*
          FROM canopy_slots s
          WHERE NOT EXISTS (
            SELECT 1
            FROM global_tree_contributions existing
            WHERE existing.slot_index = s.slot_index
          )
        ),
        numbered_targets AS (
          SELECT
            row_number() OVER (ORDER BY slot_index) AS starter_number,
            slot_index,
            pos_x,
            pos_y
          FROM free_slots
        ),
        numbered_starters AS (
          SELECT
            row_number() OVER (ORDER BY id) AS starter_number,
            id
          FROM global_tree_contributions
          WHERE id >= '30000000-0000-4000-8000-000000000001'
            AND id <= '30000000-0000-4000-8000-000000000065'
        ),
        assignments AS (
          SELECT
            starters.id,
            targets.slot_index,
            targets.pos_x,
            targets.pos_y
          FROM numbered_starters starters
          JOIN numbered_targets targets USING (starter_number)
        )
        UPDATE global_tree_contributions contribution
        SET
          slot_index = assignments.slot_index,
          pos_x = assignments.pos_x,
          pos_y = assignments.pos_y
        FROM assignments
        WHERE contribution.id = assignments.id
        """
    )


def downgrade() -> None:
    op.execute(
        """
        UPDATE global_tree_contributions
        SET slot_index = slot_index + 100000
        WHERE id >= '30000000-0000-4000-8000-000000000001'
          AND id <= '30000000-0000-4000-8000-000000000065'
        """
    )
