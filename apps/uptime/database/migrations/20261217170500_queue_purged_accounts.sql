-- Accounts deleted at the identity provider
--
-- The provider announces a deleted account by subject alone, so a request can now come without
-- an address, and `purged_at` says when the announcement arrived. Such an account is already
-- gone where it signs in, so its row cannot be cancelled and no confirmation is mailed from here.

CREATE TABLE `account_deletions_new` (
	`id` text(36) PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`subject_id` text NOT NULL,
	`email` text,
	`requested_at` integer NOT NULL,
	`purged_at` integer
);

INSERT INTO `account_deletions_new` (`id`, `created_at`, `subject_id`, `email`, `requested_at`)
SELECT `id`, `created_at`, `subject_id`, `email`, `requested_at` FROM `account_deletions`;

DROP TABLE `account_deletions`;

ALTER TABLE `account_deletions_new` RENAME TO `account_deletions`;

CREATE UNIQUE INDEX `account_deletions_subject_unique` ON `account_deletions` (`subject_id`);
