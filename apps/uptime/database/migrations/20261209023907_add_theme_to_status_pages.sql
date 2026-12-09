-- A status page's Liquid theme
--
-- `theme_source` is the JSON the author edits: the `layout` template and named partials.
-- `theme_templates` is the same set parsed and checked when saved, so a public request
-- evaluates it without parsing. `theme_enabled` decides whether the public page renders
-- through the theme; turning it off keeps the source for later. Existing pages keep the
-- built-in design.

ALTER TABLE "status_pages" ADD COLUMN "theme_source" TEXT;

ALTER TABLE "status_pages" ADD COLUMN "theme_templates" TEXT;

ALTER TABLE "status_pages" ADD COLUMN "theme_enabled" INTEGER NOT NULL DEFAULT 0;
