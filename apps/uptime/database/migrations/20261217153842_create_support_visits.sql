-- Support visits
--
-- One row per open visit: a member of the support staff using the app as a person who allowed
-- it at the identity provider. `id` is the visit's `sid` there, so a notice that the visit ended
-- finds its row. A row is the visit: deleting it signs the visitor out on their next request.

CREATE TABLE "support_visits" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "subject_id" TEXT NOT NULL,
  "actor_id" TEXT NOT NULL,
  "actor_name" TEXT NOT NULL,
  "permissions" TEXT NOT NULL,
  "ends_at" INTEGER NOT NULL,
  "created_at" INTEGER NOT NULL,
  "updated_at" INTEGER NOT NULL
);

CREATE INDEX "support_visits_subject_id_index" ON "support_visits" ("subject_id");
