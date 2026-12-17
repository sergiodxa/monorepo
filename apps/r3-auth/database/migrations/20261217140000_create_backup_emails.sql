CREATE TABLE `backup_emails` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`subject_id` text NOT NULL,
	`address` text NOT NULL,
	`verified_at` integer NOT NULL,
	`opens_at` integer,
	`closes_at` integer,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
CREATE UNIQUE INDEX `backup_emails_subject_id_unique` ON `backup_emails` (`subject_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `backup_emails_address_unique` ON `backup_emails` (`address`);
