-- Which round used the therapist's choice up. Until now the choice was deleted with the first round that answered it. If that
-- round was a grandchild's try, and the family took it off the page, the choice had gone with it. Now it steps aside instead,
-- and waits again once that round is deleted. Empty: still waiting, as every plan was until now.
ALTER TABLE plans ADD COLUMN used_by TEXT;
