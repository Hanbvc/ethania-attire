-- Ethania ERP — skema Postgres (Neon). Worker juga menjalankannya otomatis (IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS users (
  id          text PRIMARY KEY,
  email       text NOT NULL UNIQUE,
  name        text NOT NULL,
  role        text NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
  pass_hash   text NOT NULL,
  created_at  bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  text PRIMARY KEY,
  user_id     text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS login_attempts (
  k             text PRIMARY KEY,
  fails         integer NOT NULL DEFAULT 0,
  locked_until  bigint NOT NULL DEFAULT 0
);

CREATE SEQUENCE IF NOT EXISTS docs_seq;
CREATE TABLE IF NOT EXISTS docs (
  col      text NOT NULL,
  id       text NOT NULL,
  data     jsonb NOT NULL,
  deleted  boolean NOT NULL DEFAULT false,
  seq      bigint NOT NULL,
  PRIMARY KEY (col, id)
);
CREATE INDEX IF NOT EXISTS docs_seq_idx ON docs(seq);
