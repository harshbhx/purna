-- The therapist's plan can also set how loud the bell rings: 'soft', 'normal' or 'loud'.
-- Existing plans keep the normal bell.
ALTER TABLE plans ADD COLUMN bell_volume TEXT NOT NULL DEFAULT 'normal';
