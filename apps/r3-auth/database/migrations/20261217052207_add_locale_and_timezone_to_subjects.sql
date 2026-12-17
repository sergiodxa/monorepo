-- AddLocaleAndTimezoneToSubjects: adds locale and timezone to subjects.

ALTER TABLE "subjects" ADD COLUMN "locale" TEXT;

ALTER TABLE "subjects" ADD COLUMN "timezone" TEXT;
