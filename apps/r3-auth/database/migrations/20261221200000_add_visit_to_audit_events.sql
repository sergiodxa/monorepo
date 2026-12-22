ALTER TABLE `audit_events` ADD COLUMN `visit_id` text;--> statement-breakpoint
CREATE INDEX `audit_events_visit_idx` ON `audit_events` (coalesce(`visit_id`, `id`), `id`);
