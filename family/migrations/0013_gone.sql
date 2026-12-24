-- What was deleted, by its random name alone: a page, a round, a therapist's note, or a link that was stopped. Never what it was.
-- If the database ever has to be put back to an earlier minute, the same things are deleted again (scripts/put-back.ts).
-- A row goes after 30 days (src/cleanup.ts): Cloudflare's own history doesn't reach back further than that.
CREATE TABLE gone (
  what TEXT NOT NULL,
  id TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (what, id)
);
CREATE INDEX gone_by_time ON gone (at);
