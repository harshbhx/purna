-- What the family noticed at home, by day (docs/03-ARCHITECTURE.md §6.2): food left on one side, a missed sleeve, and so on.
-- One row per family, day and kind, so saying the same thing twice changes nothing. "none" is a row too: someone looked and
-- saw nothing that day, which isn't the same as nobody saying anything. The day is the family's own calendar day.
-- Its rows go with Delete everything. A new kind needs a migration here as well as NOTICED in src/lib/validate.ts.
CREATE TABLE noticed (
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  day TEXT NOT NULL CHECK (day GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  kind TEXT NOT NULL CHECK (kind IN ('plate', 'bumped', 'person', 'dressing', 'reading', 'pills', 'none')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (patient_id, day, kind)
);
