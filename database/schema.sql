CREATE SCHEMA IF NOT EXISTS fil_v2;
SET search_path TO fil_v2, public;
CREATE TABLE IF NOT EXISTS users (
 id BIGSERIAL PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
 password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin','member')),
 active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS invitations (
 id BIGSERIAL PRIMARY KEY, email TEXT NOT NULL, token_hash TEXT UNIQUE NOT NULL,
 invited_by BIGINT REFERENCES users(id), role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('admin','member')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(), expires_at TIMESTAMPTZ NOT NULL DEFAULT now()+interval '7 days',
 accepted_at TIMESTAMPTZ, revoked_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS trips (
 id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id), title TEXT NOT NULL,
 destination TEXT NOT NULL, country TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
 start_date DATE, end_date DATE, cover TEXT NOT NULL DEFAULT 'coast',
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);
CREATE TABLE IF NOT EXISTS trip_members (
 trip_id BIGINT REFERENCES trips(id) ON DELETE CASCADE, user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
 PRIMARY KEY(trip_id,user_id)
);
CREATE TABLE IF NOT EXISTS entries (
 id BIGSERIAL PRIMARY KEY, trip_id BIGINT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('place','transport','note','stay')),
 title TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', day DATE, time TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned','confirmed','completed','cancelled')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_log (id BIGSERIAL PRIMARY KEY, user_id BIGINT REFERENCES users(id), event TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires_at TIMESTAMPTZ NOT NULL);
CREATE INDEX IF NOT EXISTS trips_owner ON trips(user_id);
CREATE INDEX IF NOT EXISTS entries_trip ON entries(trip_id,day,time);
CREATE INDEX IF NOT EXISTS invites_sender ON invitations(invited_by,created_at);
ALTER TABLE entries ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS companions JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS cover_images (key TEXT PRIMARY KEY,user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,image_data TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now());

CREATE TABLE IF NOT EXISTS fil_v2.trip_favorites (user_id BIGINT NOT NULL REFERENCES fil_v2.users(id) ON DELETE CASCADE,trip_id BIGINT NOT NULL REFERENCES fil_v2.trips(id) ON DELETE CASCADE,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),PRIMARY KEY(user_id,trip_id));

ALTER TABLE fil_v2.users ADD COLUMN IF NOT EXISTS invite_tip_dismissed BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE fil_v2.users ADD COLUMN IF NOT EXISTS session_version bigint NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS fil_v2.password_recovery (
 id text PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES fil_v2.users(id) ON DELETE CASCADE,
 account_version bigint NOT NULL,
 code_digest text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '10 minutes',
 attempts smallint NOT NULL DEFAULT 0,
 status text NOT NULL DEFAULT 'sending',
 verified_at timestamptz,
 redeemed_at timestamptz,
 pending_hash text
);
CREATE INDEX IF NOT EXISTS recovery_owner ON fil_v2.password_recovery(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS recovery_time ON fil_v2.password_recovery(created_at);
