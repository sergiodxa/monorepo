CREATE TABLE `support_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`subject_id` text NOT NULL,
	`admin_id` text NOT NULL,
	`client_id` text NOT NULL,
	`reason` text NOT NULL,
	`access` text NOT NULL,
	`answer_by` integer NOT NULL,
	`allowed_at` integer,
	`open_by` integer,
	`declined_at` integer,
	`ended_at` integer,
	`last_opened_at` integer,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`admin_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
CREATE INDEX `support_requests_subject_id_index` ON `support_requests` (`subject_id`);--> statement-breakpoint
CREATE INDEX `support_requests_admin_id_index` ON `support_requests` (`admin_id`);--> statement-breakpoint
ALTER TABLE `sessions` ADD `support_request_id` text REFERENCES `support_requests`(`id`) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE `clients` ADD `support_uri` text;
