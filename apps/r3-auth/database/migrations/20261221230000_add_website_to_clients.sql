ALTER TABLE `clients` ADD `website_url` text;--> statement-breakpoint
UPDATE `clients` SET `website_url` = substr(`redirect_uri`, 1, 8 + instr(substr(`redirect_uri`, 9), '/')) WHERE (`redirect_uri` LIKE 'https://%' OR `redirect_uri` LIKE 'http://%') AND instr(substr(`redirect_uri`, 9), '/') > 0;
