-- What a therapist sets that lasts longer than one round. Empty, as on every page until now: Purna suggests each round itself, and about
-- ten minutes on most days.
-- standing: their choice for every round until they change it, a plan as in `plans` (src/lib/plan.ts), kept as JSON.
-- amount: how much they suggest, {"minutes": 15, "days": 5} a week, as JSON.
-- Each says when it was set and with which link: once the family stops that link, or its record goes, what it set goes too.
ALTER TABLE patients ADD COLUMN standing TEXT;
ALTER TABLE patients ADD COLUMN amount TEXT;
