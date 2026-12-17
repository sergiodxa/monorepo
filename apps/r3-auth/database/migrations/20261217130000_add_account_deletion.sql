ALTER TABLE `subjects` ADD `deletes_at` integer;--> statement-breakpoint
ALTER TABLE `clients` ADD `security_events_uri` text;--> statement-breakpoint
CREATE TABLE `security_events` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`client_id` text NOT NULL,
	`subject_id` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
CREATE UNIQUE INDEX `security_events_client_id_subject_id_unique` ON `security_events` (`client_id`,`subject_id`);
