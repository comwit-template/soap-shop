DROP INDEX `cart_items_sku_uq`;--> statement-breakpoint
ALTER TABLE `cart_items` ADD `box` text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `cart_items_line_uq` ON `cart_items` (`cart_id`,`sku_id`,`box`);--> statement-breakpoint
ALTER TABLE `order_items` ADD `box` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `order_items` ADD `cut` text;