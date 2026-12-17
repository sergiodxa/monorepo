CREATE TABLE `client_scopes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`client_id` text NOT NULL,
	`name` text NOT NULL,
	`label` text NOT NULL,
	`description` text,
	`makes_changes` text DEFAULT 'false' NOT NULL,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
CREATE UNIQUE INDEX `client_scopes_client_id_name_unique` ON `client_scopes` (`client_id`,`name`);--> statement-breakpoint
ALTER TABLE `agent_connections` RENAME COLUMN `access` TO `scope`;--> statement-breakpoint
UPDATE `agent_connections` SET `scope` = 'view change' WHERE `scope` = 'change';
