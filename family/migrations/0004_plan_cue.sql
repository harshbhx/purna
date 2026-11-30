-- The therapist's plan can also choose how hints reach the person and whether the wait follows their pace.
-- cue_mode: 'both' (bell and beam), 'sound' (bell only) or 'light' (beam only). adaptive: 1 = follow the
-- person's pace from hint_delay_s, 0 = fixed. Existing plans keep bell and beam with an adaptive wait.
ALTER TABLE plans ADD COLUMN cue_mode TEXT NOT NULL DEFAULT 'both';
ALTER TABLE plans ADD COLUMN adaptive INTEGER NOT NULL DEFAULT 1;
