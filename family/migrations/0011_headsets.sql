-- Reports from a test of a headset (/xr?test), when whoever did it pressed "Send it to us" (docs/03-ARCHITECTURE.md §6.2).
-- About the headset and nothing else: no name, no address, no IP, no round, and no link to a family's page.
-- A row goes after two years (src/cleanup.ts).
CREATE TABLE headsets (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  model TEXT NOT NULL,
  ready INTEGER NOT NULL,
  json TEXT NOT NULL
);
CREATE INDEX headsets_by_time ON headsets (created_at);
