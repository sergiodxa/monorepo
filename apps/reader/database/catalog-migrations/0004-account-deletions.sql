-- The accounts the identity provider says were deleted, applied to the D1 database bound as
-- PLATFORM_DB. A row is written before the notice is answered, so what the notice asked for
-- survives a queue that loses the job.
--
-- A row stays a while after everything is gone, because the payment platform announces the
-- cancellation the erasure made, and that announcement names the person. The daily sweep
-- erases once more and then deletes the row.

CREATE TABLE account_deletions (
	-- The person, as the identity provider names them, which also named their object.
	subject TEXT PRIMARY KEY,
	requested_at INTEGER NOT NULL,
	-- When everything the app held was first gone, NULL while any of it may remain.
	erased_at INTEGER
);
