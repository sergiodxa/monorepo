CREATE TABLE `email_codes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`email_address` text NOT NULL,
	`code_hash` text,
	`attempts` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`burst_started_at` integer NOT NULL,
	`burst_count` integer NOT NULL,
	`day_started_at` integer NOT NULL,
	`day_count` integer NOT NULL
);--> statement-breakpoint
CREATE UNIQUE INDEX `email_codes_email_address_unique` ON `email_codes` (`email_address`);
