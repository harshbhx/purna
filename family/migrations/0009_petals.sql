-- A round's flower, kept beside its counts so a list of rounds can draw the real one without reading every search: which of
-- the whole ones were found, the left side then the right, each from the far edge of the table to the near one
-- ("110111/111111"; src/lib/petals.ts). Rounds saved before this have none, and theirs is drawn from the counts.
ALTER TABLE sessions ADD COLUMN petals TEXT;
