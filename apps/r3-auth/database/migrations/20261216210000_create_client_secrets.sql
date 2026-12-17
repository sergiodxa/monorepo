CREATE TABLE `client_secrets` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`client_id` text NOT NULL,
	`name` text NOT NULL,
	`secret` text NOT NULL,
	`last_used_at` integer,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
CREATE INDEX `client_secrets_client_id_index` ON `client_secrets` (`client_id`);--> statement-breakpoint
INSERT INTO `client_secrets` (`id`, `created_at`, `updated_at`, `client_id`, `name`, `secret`) SELECT `id`, `created_at`, `updated_at`, `id`, 'Default', `secret` FROM `clients` WHERE `secret` <> '';
