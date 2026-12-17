-- The support visits under way: a member of the support staff using the app as a reader
-- who asked for help, applied to the D1 database bound as PLATFORM_DB.
--
-- The row is the visit. It is written when the visit's sign-in finishes and deleted when
-- either side ends it, so a visitor's session answers only while its row is here and its
-- time has not run out.
--
-- It lives beside the catalog rather than in the reader's own object, so a visit ends
-- without opening anybody's storage.

CREATE TABLE support_visits (
	-- The session's own id at the identity provider, which names the visit in the notice
	-- that ends it.
	id TEXT PRIMARY KEY,
	-- The reader being visited.
	subject_id TEXT NOT NULL,
	-- The member of the support staff, and the name every page shows them by.
	actor_id TEXT NOT NULL,
	actor_name TEXT NOT NULL,
	-- What the reader allowed, as permission names separated by spaces.
	permissions TEXT NOT NULL,
	ends_at INTEGER NOT NULL,
	created_at INTEGER NOT NULL,
	updated_at INTEGER NOT NULL
);

-- Reached when somebody's account is deleted, whichever side of a visit they were on.
CREATE INDEX support_visits_subject_idx ON support_visits (subject_id);
