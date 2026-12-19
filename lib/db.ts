import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { pickOrnamentPosition } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "christmas.db");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

declare global {
  var __cwbDb: DatabaseSync | undefined;
}

export function getDb(): DatabaseSync {
  if (global.__cwbDb) {
    return global.__cwbDb;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");

  migrate(db);
  seedIfEmpty(db);

  global.__cwbDb = db;
  return db;
}

function migrate(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS guest_profiles (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL DEFAULT '',
      email TEXT,
      phone TEXT,
      visit_count INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_guest_profiles_email
      ON guest_profiles(email) WHERE email IS NOT NULL;

    CREATE TABLE IF NOT EXISTS guest_sessions (
      id TEXT PRIMARY KEY,
      guest_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      user_agent_label TEXT NOT NULL DEFAULT 'Browser',
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_used_at TEXT NOT NULL,
      FOREIGN KEY (guest_id) REFERENCES guest_profiles(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_guest_sessions_guest_id
      ON guest_sessions(guest_id);

    CREATE TABLE IF NOT EXISTS guest_recovery_tokens (
      id TEXT PRIMARY KEY,
      guest_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      purpose TEXT NOT NULL DEFAULT 'access_link',
      label TEXT NOT NULL DEFAULT 'Private recovery link',
      expires_at TEXT NOT NULL,
      used_at TEXT,
      revoked_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (guest_id) REFERENCES guest_profiles(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_guest_recovery_tokens_guest_id
      ON guest_recovery_tokens(guest_id);

    CREATE TABLE IF NOT EXISTS wishes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_guest_id TEXT,
      name TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL DEFAULT 0,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      amount INTEGER NOT NULL,
      location TEXT NOT NULL,
      image TEXT NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Approved',
      story TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (owner_guest_id) REFERENCES guest_profiles(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_wishes_owner_guest_id
      ON wishes(owner_guest_id);

    CREATE TABLE IF NOT EXISTS wish_contributions (
      id TEXT PRIMARY KEY,
      wish_id INTEGER NOT NULL,
      contributor_guest_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (wish_id) REFERENCES wishes(id) ON DELETE CASCADE,
      FOREIGN KEY (contributor_guest_id) REFERENCES guest_profiles(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_wish_contributions_guest_id
      ON wish_contributions(contributor_guest_id);

    CREATE INDEX IF NOT EXISTS idx_wish_contributions_wish_id
      ON wish_contributions(wish_id);

    CREATE TABLE IF NOT EXISTS saved_wishes (
      guest_id TEXT NOT NULL,
      wish_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (guest_id, wish_id),
      FOREIGN KEY (guest_id) REFERENCES guest_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (wish_id) REFERENCES wishes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS volunteer_activities (
      id TEXT PRIMARY KEY,
      guest_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      hours REAL NOT NULL DEFAULT 2,
      status TEXT NOT NULL DEFAULT 'Pledged',
      created_at TEXT NOT NULL,
      FOREIGN KEY (guest_id) REFERENCES guest_profiles(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_volunteer_activities_guest_id
      ON volunteer_activities(guest_id);

    CREATE TABLE IF NOT EXISTS memory_trees (
      id TEXT PRIMARY KEY,
      owner_guest_id TEXT,
      name TEXT NOT NULL,
      theme TEXT NOT NULL DEFAULT 'traditional',
      background TEXT NOT NULL DEFAULT 'midnight-pine',
      personal_message TEXT NOT NULL DEFAULT '',
      share_token TEXT NOT NULL UNIQUE,
      privacy TEXT NOT NULL DEFAULT 'unlisted',
      allow_contributions INTEGER NOT NULL DEFAULT 1,
      require_approval INTEGER NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (owner_guest_id) REFERENCES guest_profiles(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_memory_trees_owner_guest_id
      ON memory_trees(owner_guest_id);

    CREATE INDEX IF NOT EXISTS idx_memory_trees_share_token
      ON memory_trees(share_token);

    CREATE TABLE IF NOT EXISTS tree_memories (
      id TEXT PRIMARY KEY,
      tree_id TEXT NOT NULL,
      contributor_guest_id TEXT,
      memory_type TEXT NOT NULL DEFAULT 'memory',
      display_name TEXT NOT NULL,
      message TEXT NOT NULL,
      image_url TEXT,
      decoration_type TEXT NOT NULL DEFAULT 'ornament',
      decoration_color TEXT NOT NULL DEFAULT '#b13e42',
      pos_x REAL NOT NULL DEFAULT 50,
      pos_y REAL NOT NULL DEFAULT 50,
      is_anonymous INTEGER NOT NULL DEFAULT 0,
      approval_status TEXT NOT NULL DEFAULT 'approved',
      created_at TEXT NOT NULL,
      FOREIGN KEY (tree_id) REFERENCES memory_trees(id) ON DELETE CASCADE,
      FOREIGN KEY (contributor_guest_id) REFERENCES guest_profiles(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tree_memories_tree_id
      ON tree_memories(tree_id);

    CREATE INDEX IF NOT EXISTS idx_tree_memories_contributor_guest_id
      ON tree_memories(contributor_guest_id);
  `);
}

function seedIfEmpty(db: DatabaseSync) {
  const wishCountRow = db
    .prepare("SELECT COUNT(*) as count FROM wishes")
    .get() as { count: number };

  const now = new Date().toISOString();

  if (wishCountRow.count === 0) {
    const insertWish = db.prepare(`
      INSERT INTO wishes (
        owner_guest_id, name, is_anonymous, title, description,
        category, amount, location, image, progress, status, story, created_at
      ) VALUES (NULL, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedWishes = [
      {
        name: "Amara",
        title: "A warm coat for winter walks",
        description:
          "A warm, waterproof coat would mean Amara can keep walking to school comfortably, whatever the weather.",
        category: "Clothing",
        amount: 68,
        location: "East London",
        image:
          "https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=1000&q=85",
        progress: 65,
        status: "Partially fulfilled",
        story: "Amara loves getting outside and exploring with her little brother.",
      },
      {
        name: "Leo",
        title: "Books to take me on adventures",
        description:
          "A little set of books of my own would give me new worlds to explore over the school holidays.",
        category: "School supplies",
        amount: 35,
        location: "Bristol",
        image:
          "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1000&q=85",
        progress: 0,
        status: "Approved",
        story: "Leo is a curious reader who especially loves stories about space.",
      },
      {
        name: "Nia",
        title: "A Christmas dinner to share",
        description:
          "This year, Nia's family hopes to gather around a proper Christmas dinner and make a happy memory together.",
        category: "Food",
        amount: 55,
        location: "Manchester",
        image:
          "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85",
        progress: 30,
        status: "Partially fulfilled",
        story: "Nia loves helping in the kitchen and setting the table for everyone.",
      },
      {
        name: "A local family",
        title: "A first trip to the theatre",
        description:
          "A day out together would be a very special treat for three siblings who have never seen a live show.",
        category: "Experiences",
        amount: 90,
        location: "Leeds",
        image:
          "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1000&q=85",
        progress: 0,
        status: "Approved",
        story: "The children love putting on little performances for their family.",
      },
    ];

    for (const w of seedWishes) {
      insertWish.run(
        w.name,
        w.title,
        w.description,
        w.category,
        w.amount,
        w.location,
        w.image,
        w.progress,
        w.status,
        w.story,
        now,
      );
    }
  }

  const demoTreeCount = db
    .prepare("SELECT COUNT(*) as count FROM memory_trees WHERE is_demo = 1")
    .get() as { count: number };

  if (demoTreeCount.count === 0) {
    const insertTree = db.prepare(`
      INSERT INTO memory_trees (
        id, owner_guest_id, name, theme, background, personal_message,
        share_token, privacy, allow_contributions, require_approval, is_demo,
        created_at, updated_at
      ) VALUES (?, NULL, ?, ?, ?, ?, ?, 'public', 1, 0, 1, ?, ?)
    `);

    const insertMemory = db.prepare(`
      INSERT INTO tree_memories (
        id, tree_id, contributor_guest_id, memory_type, display_name,
        message, image_url, decoration_type, decoration_color,
        pos_x, pos_y, is_anonymous, approval_status, created_at
      ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', ?)
    `);

    const demoTrees: Array<{
      id: string;
      shareToken: string;
      name: string;
      theme: string;
      background: string;
      personalMessage: string;
      memories: Array<{
        memoryType: string;
        displayName: string;
        message: string;
        imageUrl: string | null;
        decorationType:
          | "ornament"
          | "light"
          | "star"
          | "bell"
          | "snowflake"
          | "gift"
          | "ribbon";
        color: string;
        isAnonymous?: boolean;
      }>;
    }> = [
      {
        id: crypto.randomUUID(),
        shareToken: "demo-family-hearth",
        name: "The Miller Family Hearth",
        theme: "traditional",
        background: "warm-hearth",
        personalMessage:
          "A quiet place for our cousins, aunts, uncles, and chosen family to hang a memory, share a laugh, and keep each other close this Christmas.",
        memories: [
          {
            memoryType: "memory",
            displayName: "Grandma Rose",
            message:
              "Still thinking about the year we burnt the mince pies and laughed until our cheeks hurt. Best pudding we ever had.",
            imageUrl:
              "https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=900&q=85",
            decorationType: "ornament" as const,
            color: "#b13e42",
          },
          {
            memoryType: "appreciation",
            displayName: "Daniel",
            message:
              "Thank you to everyone who showed up with soup and warm hugs after the move in October. You made our new house feel like home.",
            imageUrl: null,
            decorationType: "star" as const,
            color: "#d8b15b",
          },
          {
            memoryType: "wish",
            displayName: "Sophie",
            message:
              "Wishing us all slow mornings, full teapots, and at least one snowy walk together before spring.",
            imageUrl: null,
            decorationType: "snowflake" as const,
            color: "#f3e3c3",
          },
          {
            memoryType: "photo",
            displayName: "Aunt Clara",
            message:
              "From last December's table — so grateful we get to gather again this year.",
            imageUrl:
              "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=900&q=85",
            decorationType: "bell" as const,
            color: "#d1a758",
          },
          {
            memoryType: "resolution",
            displayName: "Sam",
            message:
              "My New Year resolution: write more real postcards and call Mum every Sunday before dinner.",
            imageUrl: null,
            decorationType: "ribbon" as const,
            color: "#b13e42",
          },
          {
            memoryType: "message",
            displayName: "Maya",
            message:
              "Sending love across the ocean from Vancouver! Hang a bell for me and save a slice of Christmas cake.",
            imageUrl: null,
            decorationType: "light" as const,
            color: "#ffe6a3",
          },
          {
            memoryType: "memory",
            displayName: "Uncle Pete",
            message:
              "Remember when Leo stayed awake till 4am listening for sleigh bells and fell asleep in the hallway holding a carrot?",
            imageUrl: null,
            decorationType: "ornament" as const,
            color: "#2d6a4f",
          },
          {
            memoryType: "appreciation",
            displayName: "Anonymous friend",
            message:
              "Grateful for a family that always keeps an extra chair pulled up to the table.",
            imageUrl: null,
            decorationType: "gift" as const,
            color: "#b13e42",
            isAnonymous: true,
          },
          {
            memoryType: "wish",
            displayName: "Hannah",
            message:
              "May next year bring gentler days, good health for Grandad, and plenty of board game rematches.",
            imageUrl: null,
            decorationType: "gift" as const,
            color: "#d1a758",
          },
        ],
      },
      {
        id: crypto.randomUUID(),
        shareToken: "demo-golden-gathering",
        name: "Golden Eve Circle",
        theme: "golden",
        background: "midnight-pine",
        personalMessage:
          "For the friends who turned ordinary evenings into golden memories. Leave a sparkle for 2027.",
        memories: [
          {
            memoryType: "appreciation",
            displayName: "Priya",
            message:
              "Thank you all for the Friday potlucks and honest conversations. Here is to another year of showing up.",
            imageUrl: null,
            decorationType: "star" as const,
            color: "#f4de9d",
          },
          {
            memoryType: "resolution",
            displayName: "Toby",
            message:
              "Learn to bake sourdough properly and finally take that weekend train up to Edinburgh.",
            imageUrl: null,
            decorationType: "ornament" as const,
            color: "#d8b15b",
          },
          {
            memoryType: "photo",
            displayName: "Elena",
            message:
              "Warm lights, soft jazz, and the best company I could ever ask for.",
            imageUrl:
              "https://images.unsplash.com/photo-1513883049090-d0b7439799bf?auto=format&fit=crop&w=900&q=85",
            decorationType: "light" as const,
            color: "#fff1bd",
          },
          {
            memoryType: "wish",
            displayName: "Marcus",
            message:
              "Wishing everyone calm minds, brave ideas, and unexpected kindness.",
            imageUrl: null,
            decorationType: "bell" as const,
            color: "#d8b15b",
          },
          {
            memoryType: "message",
            displayName: "Nadia",
            message:
              "Still smiling about our summer picnic in the pouring rain under that tiny umbrella.",
            imageUrl: null,
            decorationType: "ribbon" as const,
            color: "#f4de9d",
          },
          {
            memoryType: "wish",
            displayName: "Jules",
            message: "More candlelit dinners and fewer late-night emails in 2027!",
            imageUrl: null,
            decorationType: "gift" as const,
            color: "#a67c37",
          },
        ],
      },
      {
        id: crypto.randomUUID(),
        shareToken: "demo-winter-wonderland",
        name: "Maple Street Neighbours",
        theme: "winter",
        background: "snowy-twilight",
        personalMessage:
          "Sharing gratitude, favourite winter moments, and cheerful wishes up and down Maple Street.",
        memories: [
          {
            memoryType: "message",
            displayName: "No. 14",
            message:
              "Thank you to whoever left hot chocolate on our doorstep during the frost. You made our week.",
            imageUrl: null,
            decorationType: "snowflake" as const,
            color: "#d9ebf2",
          },
          {
            memoryType: "wish",
            displayName: "The Patels",
            message:
              "Wishing our wonderful street a peaceful holiday and happy, healthy new year.",
            imageUrl: null,
            decorationType: "star" as const,
            color: "#ffffff",
          },
          {
            memoryType: "appreciation",
            displayName: "Grace",
            message:
              "Shoutout to Arthur at No. 8 for always clearing the icy footpath before anyone else wakes up.",
            imageUrl: null,
            decorationType: "bell" as const,
            color: "#c0ced8",
          },
          {
            memoryType: "memory",
            displayName: "Ben & Lily",
            message:
              "Carolling down the cul-de-sac with lanterns was the highlight of December for the kids.",
            imageUrl: null,
            decorationType: "ornament" as const,
            color: "#7ca8bd",
          },
          {
            memoryType: "resolution",
            displayName: "Olivia",
            message:
              "Host our first street book-swap bench in the spring!",
            imageUrl: null,
            decorationType: "light" as const,
            color: "#bfe6f2",
          },
          {
            memoryType: "message",
            displayName: "Anonymous friend",
            message:
              "Proud to live on a street that looks out for one another.",
            imageUrl: null,
            decorationType: "gift" as const,
            color: "#476c84",
            isAnonymous: true,
          },
        ],
      },
    ];

    for (const tree of demoTrees) {
      insertTree.run(
        tree.id,
        tree.name,
        tree.theme,
        tree.background,
        tree.personalMessage,
        tree.shareToken,
        now,
        now,
      );

      let ornamentIndex = 0;
      let giftIndex = 0;
      for (const mem of tree.memories) {
        const pos =
          mem.decorationType === "gift"
            ? pickOrnamentPosition("gift", giftIndex++)
            : pickOrnamentPosition(mem.decorationType, ornamentIndex++);

        insertMemory.run(
          crypto.randomUUID(),
          tree.id,
          mem.memoryType,
          mem.displayName,
          mem.message,
          mem.imageUrl,
          mem.decorationType,
          mem.color,
          pos.x,
          pos.y,
          mem.isAnonymous ? 1 : 0,
          now,
        );
      }
    }
  }
}
