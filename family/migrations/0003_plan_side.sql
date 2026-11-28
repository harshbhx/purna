-- The therapist's plan can also set the neglected side ("L" or "R"); existing plans are for the left.
ALTER TABLE plans ADD COLUMN side TEXT NOT NULL DEFAULT 'L';
