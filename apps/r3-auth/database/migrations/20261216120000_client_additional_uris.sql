ALTER TABLE `clients` ADD `additional_redirect_uris` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `clients` ADD `additional_logout_uris` text DEFAULT '[]' NOT NULL;
