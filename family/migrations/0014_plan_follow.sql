-- A therapist can start the next sittings with things to follow, toward the side the plan names (web/src/lib/follow.ts). 1 = yes,
-- 0 = no. Empty: this plan doesn't say, as every plan until now, and the device stays as the family set it.
ALTER TABLE plans ADD COLUMN follow INTEGER;
