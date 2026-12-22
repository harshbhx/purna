-- "Tell me when it's ready": people waiting for Purna on a headset or a pair of glasses (docs/03-ARCHITECTURE.md §6.2).
-- One row per address and device, with only what that one email needs: no name, no IP address, no reason.
-- A row goes once the email is sent, when the person takes themselves off, or after two years (src/cleanup.ts).
CREATE TABLE notify (
  email TEXT NOT NULL,
  device TEXT NOT NULL,
  lang TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (email, device)
);
