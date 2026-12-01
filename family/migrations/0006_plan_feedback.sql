-- The therapist's plan can choose what the person sees at the end: 'replay' (their search drawn back on the
-- table, then the report card) or 'simple' (one plain line). Existing plans keep the replay.
ALTER TABLE plans ADD COLUMN feedback TEXT NOT NULL DEFAULT 'replay';
