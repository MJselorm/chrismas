"""Seed welcoming wishes across the shared Global Christmas Tree.

Revision ID: 20261219_0003
Revises: 20261219_0002
Create Date: 2026-12-19
"""

from typing import Sequence, Union

from alembic import op

revision: str = "20261219_0003"
down_revision: Union[str, None] = "20261219_0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        INSERT INTO global_tree_contributions (
          id, contributor_guest_id, slot_index, pos_x, pos_y,
          display_name, message, memory_type, decoration_type,
          decoration_color, image_url, is_anonymous, moderation_status,
          report_count, created_at
        ) VALUES
        ('20000000-0000-4000-8000-000000000001', NULL, 2, 43.50, 22.50, 'Ava in Seattle', 'Wishing everyone a season filled with warm kitchens, familiar songs, and someone to share the quiet moments.', 'wish', 'star', '#f4d786', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000002', NULL, 7, 44.30, 26.45, 'Anonymous friend', 'May hope find us exactly where we need it most.', 'wish', 'snowflake', '#d9ebf2', NULL, true, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000003', NULL, 10, 55.70, 26.45, 'Noah, Dublin', 'For my neighbours, thank you for turning an ordinary street into a community.', 'appreciation', 'bell', '#e9c46a', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000004', NULL, 18, 58.71, 30.95, 'Lina', 'I hope every child discovers one new thing that makes their eyes light up this year.', 'wish', 'ornament', '#b13e42', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000005', NULL, 27, 58.22, 36.55, 'Theo & Grace', 'Remembering the snowy mornings when the whole family made pancakes together.', 'memory', 'ribbon', '#d64550', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000006', NULL, 33, 42.05, 41.05, 'Mina, Seoul', 'May the coming year bring courage for hard conversations and joy for small victories.', 'resolution', 'light', '#ffe6a3', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000007', NULL, 40, 64.32, 39.95, 'Anonymous friend', 'Sending a little peace to anyone celebrating while missing someone.', 'wish', 'snowflake', '#ffffff', NULL, true, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000008', NULL, 44, 36.15, 45.55, 'Carlos, Madrid', 'Grateful for every coffee shared with someone who helped us feel less alone.', 'appreciation', 'gift', '#d1a758', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000009', NULL, 47, 45.38, 45.55, 'Zuri', 'A wish for clean water, safe schools, and plenty of reasons to laugh in every town.', 'wish', 'star', '#ffd15c', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000010', NULL, 55, 70.00, 45.00, 'Benji', 'My resolution is to call the people I love before I am too busy.', 'resolution', 'bell', '#2a9d8f', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000011', NULL, 63, 50.00, 50.05, 'Family from Cape Town', 'For shared tables, open hearts, and no one having to spend the season alone.', 'wish', 'ornament', '#7ca8bd', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000012', NULL, 70, 72.40, 48.95, 'Anonymous friend', 'May rest come easily and tomorrow feel a little less heavy.', 'message', 'light', '#fff1bd', NULL, true, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000013', NULL, 75, 37.60, 53.45, 'Iris, Helsinki', 'Thank you to the teachers who notice the quiet students and make them feel seen.', 'appreciation', 'ribbon', '#d64550', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000014', NULL, 82, 59.30, 54.00, 'Mateo', 'Wishing for more long walks, fewer hurried meals, and good news from far away.', 'wish', 'snowflake', '#d9ebf2', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000015', NULL, 88, 22.80, 57.95, 'The Adebayo Family', 'Our brightest memory: building the tallest gingerbread house and laughing when it fell.', 'memory', 'ornament', '#b13e42', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000016', NULL, 92, 34.89, 58.50, 'Anonymous friend', 'A wish for kindness to arrive before we run out of time to receive it.', 'wish', 'star', '#f4d786', NULL, true, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000017', NULL, 95, 43.96, 58.50, 'Sofia, Buenos Aires', 'May friendship cross every border and language feel less important than care.', 'message', 'bell', '#e9c46a', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000018', NULL, 105, 74.18, 59.05, 'Leah', 'Next year I will make room for creativity, music, and people who energize my spirit.', 'resolution', 'light', '#2d6a4f', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000019', NULL, 112, 36.03, 62.45, 'Jules, Paris', 'For everyone making a fresh start: I am cheering quietly for you.', 'appreciation', 'ornament', '#d64550', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000020', NULL, 123, 70.18, 63.55, 'Anonymous friend', 'May the warmth of this tree reach homes that feel especially cold tonight.', 'wish', 'snowflake', '#ffffff', NULL, true, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000021', NULL, 128, 21.23, 66.95, 'Ravi, Mumbai', 'Celebrating the aunties, cooks, and storytellers who kept our traditions glowing.', 'memory', 'bell', '#d1a758', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000022', NULL, 135, 42.43, 67.50, 'Emma', 'A wish that every volunteer feels how much their little acts matter.', 'appreciation', 'star', '#ffd15c', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000023', NULL, 144, 69.69, 67.50, 'Kwame, Kumasi', 'May everyone find the opportunity that lets their talents become hope for others.', 'wish', 'ribbon', '#7f5af0', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000024', NULL, 150, 19.09, 72.00, 'Anonymous friend', 'Tonight I am choosing gratitude for simply still being here.', 'memory', 'light', '#ffe6a3', NULL, true, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000025', NULL, 158, 43.82, 71.45, 'Nora & Max', 'My resolution: spend more time outside and listen more carefully inside.', 'resolution', 'ornament', '#2a9d8f', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000026', NULL, 165, 65.45, 72.00, 'Harper, Toronto', 'Thank you to our library staff for welcoming every curious mind through the door.', 'appreciation', 'bell', '#e9c46a', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000027', NULL, 172, 14.20, 76.50, 'Anonymous friend', 'May there be a place at the table for every person who arrives late or tired.', 'wish', 'snowflake', '#d9ebf2', NULL, true, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000028', NULL, 180, 38.07, 75.95, 'Camila', 'I remember our first snowball fight and the hot chocolate that followed. Pure joy.', 'memory', 'ornament', '#b13e42', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000029', NULL, 188, 61.93, 77.05, 'Sam from Bristol', 'Hoping for more community gardens, shared tools, and neighbours who know each other.', 'wish', 'ribbon', '#2d6a4f', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000030', NULL, 196, 85.80, 76.50, 'Anonymous friend', 'May courage feel possible, even if it begins with one very small step.', 'resolution', 'star', '#f4d786', NULL, true, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000031', NULL, 205, 43.10, 80.50, 'The Wilson Family', 'A gift of gratitude for the people who kept bringing soup, hope, and laughter.', 'appreciation', 'gift', '#d64550', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000032', NULL, 215, 77.60, 81.05, 'Milo', 'Wishing for peace at home, patience with ourselves, and good things to share.', 'wish', 'ornament', '#7ca8bd', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000033', NULL, 219, 22.00, 88.20, 'Friends of the library', 'Leaving this wrapped gift of thanks for every story that carried us through.', 'appreciation', 'gift', '#d1a758', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000034', NULL, 221, 34.00, 88.20, 'Anonymous friend', 'May 2027 be kinder to the people still finding their way.', 'resolution', 'gift', '#b13e42', NULL, true, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000035', NULL, 224, 54.00, 88.20, 'The Nguyen Family', 'Sending a gift of warm memories to all our family across the ocean.', 'memory', 'gift', '#2d6a4f', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000036', NULL, 227, 72.00, 88.20, 'Rosa', 'A wish for healthier communities and more time for the people we love.', 'wish', 'gift', '#d64550', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000037', NULL, 229, 84.00, 88.20, 'Anonymous friend', 'Leaving a bright little present for the next stranger who needs hope.', 'wish', 'gift', '#f4d786', NULL, true, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000038', NULL, 231, 19.00, 92.60, 'From New Zealand', 'Wishing everyone a summer beach day, a winter cocoa, or whatever feels like home.', 'wish', 'gift', '#7ca8bd', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000039', NULL, 234, 37.00, 92.60, 'Jamie', 'My gift to the world: volunteer twice a month and learn one new kindness.', 'resolution', 'gift', '#2a9d8f', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000040', NULL, 236, 50.00, 92.60, 'Anonymous friend', 'May every lonely person find one unexpected reason to smile today.', 'wish', 'gift', '#b13e42', NULL, true, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000041', NULL, 238, 63.00, 92.60, 'Elena, Rome', 'A gift of patience for busy parents and support for every tired caregiver.', 'appreciation', 'gift', '#d64550', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000042', NULL, 240, 75.00, 92.60, 'Omar', 'Wishing for more conversation, less assumption, and a fair chance for every dream.', 'wish', 'gift', '#f4d786', NULL, false, 'visible', 0, now()),
        ('20000000-0000-4000-8000-000000000043', NULL, 242, 87.00, 92.60, 'Anonymous friend', 'May there always be light on the porch and warmth waiting inside.', 'wish', 'gift', '#ffffff', NULL, true, 'visible', 0, now())
        ON CONFLICT (slot_index) DO NOTHING
        """
    )


def downgrade() -> None:
    op.execute(
        """
        DELETE FROM global_tree_contributions
        WHERE id >= '20000000-0000-4000-8000-000000000001'
          AND id <= '20000000-0000-4000-8000-000000000043'
        """
    )
