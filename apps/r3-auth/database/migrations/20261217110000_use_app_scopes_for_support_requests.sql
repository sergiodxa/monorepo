ALTER TABLE `support_requests` RENAME COLUMN `access` TO `scope`;--> statement-breakpoint
UPDATE `support_requests` SET `scope` = 'view change' WHERE `scope` = 'change';
