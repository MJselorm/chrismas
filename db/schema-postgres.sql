-- Reference PostgreSQL + Row Level Security (RLS) schema for Christmas Wish Bridge
-- The running hackathon MVP uses built-in node:sqlite (data/christmas.db) with
-- identical relational structure and server-side ownership verification in lib/security.ts.

CREATE TABLE IF NOT EXISTS guest_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name TEXT NOT NULL DEFAULT '',
  email TEXT,
  phone TEXT,
  visit_count INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_guest_profiles_email ON guest_profiles (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS guest_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID NOT NULL REFERENCES guest_profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  user_agent_label TEXT NOT NULL DEFAULT 'Browser',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS guest_recovery_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID NOT NULL REFERENCES guest_profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  purpose TEXT NOT NULL CHECK (purpose IN ('access_link', 'email_recovery')),
  label TEXT NOT NULL DEFAULT 'Private recovery link',
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS memory_trees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_guest_id UUID REFERENCES guest_profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT 'traditional',
  background TEXT NOT NULL DEFAULT 'midnight-pine',
  personal_message TEXT NOT NULL DEFAULT '',
  share_token TEXT NOT NULL UNIQUE,
  privacy TEXT NOT NULL DEFAULT 'unlisted' CHECK (privacy IN ('public', 'unlisted', 'private')),
  allow_contributions BOOLEAN NOT NULL DEFAULT true,
  require_approval BOOLEAN NOT NULL DEFAULT false,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tree_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tree_id UUID NOT NULL REFERENCES memory_trees(id) ON DELETE CASCADE,
  contributor_guest_id UUID REFERENCES guest_profiles(id) ON DELETE SET NULL,
  memory_type TEXT NOT NULL DEFAULT 'memory',
  display_name TEXT NOT NULL,
  message TEXT NOT NULL,
  image_url TEXT,
  decoration_type TEXT NOT NULL DEFAULT 'ornament',
  decoration_color TEXT NOT NULL DEFAULT '#b13e42',
  pos_x DOUBLE PRECISION NOT NULL DEFAULT 50,
  pos_y DOUBLE PRECISION NOT NULL DEFAULT 50,
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  approval_status TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('approved', 'pending', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS (when using Supabase/Neon Postgres with app.current_guest_id GUC set by server)
ALTER TABLE guest_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE guest_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE guest_recovery_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_trees ENABLE ROW LEVEL SECURITY;
ALTER TABLE tree_memories ENABLE ROW LEVEL SECURITY;

CREATE POLICY guest_profiles_self ON guest_profiles
  USING (id = NULLIF(current_setting('app.current_guest_id', true), '')::uuid);

CREATE POLICY guest_recovery_tokens_self ON guest_recovery_tokens
  USING (guest_id = NULLIF(current_setting('app.current_guest_id', true), '')::uuid);

CREATE POLICY memory_trees_read ON memory_trees FOR SELECT
  USING (
    privacy IN ('public', 'unlisted')
    OR owner_guest_id = NULLIF(current_setting('app.current_guest_id', true), '')::uuid
  );

CREATE POLICY memory_trees_owner_write ON memory_trees FOR ALL
  USING (owner_guest_id = NULLIF(current_setting('app.current_guest_id', true), '')::uuid);

CREATE POLICY tree_memories_read ON tree_memories FOR SELECT
  USING (
    approval_status = 'approved'
    OR contributor_guest_id = NULLIF(current_setting('app.current_guest_id', true), '')::uuid
    OR EXISTS (
      SELECT 1 FROM memory_trees t
      WHERE t.id = tree_memories.tree_id
      AND t.owner_guest_id = NULLIF(current_setting('app.current_guest_id', true), '')::uuid
    )
  );
