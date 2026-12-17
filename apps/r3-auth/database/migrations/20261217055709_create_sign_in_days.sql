-- CreateSignInDays: how many sign-ins each way in accepted and refused, one row per UTC day.

CREATE TABLE "sign_in_days" (
	"id" TEXT PRIMARY KEY NOT NULL,
	"created_at" INTEGER NOT NULL,
	"updated_at" INTEGER NOT NULL,
	"day" TEXT NOT NULL,
	"method" TEXT NOT NULL,
	"accepted" INTEGER NOT NULL DEFAULT 0,
	"refused" INTEGER NOT NULL DEFAULT 0
);

CREATE UNIQUE INDEX "sign_in_days_day_method_unique" ON "sign_in_days" ("day", "method");
