ALTER TABLE `email_codes` ADD `nonce_hash` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `subjects` ADD `sign_ins_ended_at` integer;
