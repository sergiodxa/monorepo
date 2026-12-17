CREATE TABLE `agent_connections` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`subject_id` text NOT NULL,
	`client_id` text NOT NULL,
	`agent_id` text NOT NULL,
	`agent_name` text NOT NULL,
	`access` text NOT NULL,
	`refresh_token_hash` text,
	`previous_token_hash` text,
	`renewed_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
CREATE INDEX `agent_connections_subject_id_index` ON `agent_connections` (`subject_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `agent_connections_refresh_token_hash_unique` ON `agent_connections` (`refresh_token_hash`);--> statement-breakpoint
CREATE INDEX `agent_connections_previous_token_hash_index` ON `agent_connections` (`previous_token_hash`);--> statement-breakpoint
ALTER TABLE `clients` ADD `resource_uri` text;--> statement-breakpoint
CREATE UNIQUE INDEX `clients_resource_uri_unique` ON `clients` (`resource_uri`);
