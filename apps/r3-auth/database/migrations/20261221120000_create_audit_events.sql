CREATE TABLE `audit_events` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`action` text NOT NULL,
	`outcome` text NOT NULL,
	`actor_type` text NOT NULL,
	`actor_id` text,
	`subject_id` text,
	`client_id` text,
	`details` text NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`trace_id` text
);--> statement-breakpoint
CREATE INDEX `audit_events_actor_id_idx` ON `audit_events` (`actor_id`, `id`);--> statement-breakpoint
CREATE INDEX `audit_events_subject_id_idx` ON `audit_events` (`subject_id`, `id`);--> statement-breakpoint
CREATE INDEX `audit_events_client_id_idx` ON `audit_events` (`client_id`, `id`);--> statement-breakpoint
CREATE INDEX `audit_events_action_idx` ON `audit_events` (`action`, `id`);
