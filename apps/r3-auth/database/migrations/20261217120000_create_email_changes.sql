CREATE TABLE `email_changes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`subject_id` text NOT NULL,
	`previous_address` text NOT NULL,
	`proved_at` integer NOT NULL,
	`changed_at` integer NOT NULL,
	`undo_until` integer NOT NULL,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
CREATE INDEX `email_changes_subject_id_index` ON `email_changes` (`subject_id`);
