-- The therapist can also ask for a check next: the same kind of table every time, with no hints, to compare one with the
-- last (Core/Check.ts). check_next: 1 = a check, 0 = a round of practice, as every plan was until now. A check uses up a plan
-- for a check, and practice one for practice; either leaves the other waiting.
ALTER TABLE plans ADD COLUMN check_next INTEGER NOT NULL DEFAULT 0;
