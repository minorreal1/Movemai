CREATE TABLE `limits` (
	`actor` text NOT NULL,
	`bucket` integer NOT NULL,
	`attempts` integer NOT NULL,
	PRIMARY KEY(`actor`, `bucket`)
);
--> statement-breakpoint
CREATE TABLE `members` (
	`party` text NOT NULL,
	`guest` text NOT NULL,
	PRIMARY KEY(`party`, `guest`),
	FOREIGN KEY (`party`) REFERENCES `parties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `membership` ON `members` (`guest`);--> statement-breakpoint
CREATE TABLE `parties` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`venue` text NOT NULL,
	`sport` text NOT NULL,
	`start` integer NOT NULL,
	`capacity` integer NOT NULL,
	`invite` text NOT NULL,
	`expiry` integer NOT NULL,
	`locked` integer DEFAULT 0 NOT NULL,
	`reported` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `parties_invite_unique` ON `parties` (`invite`);--> statement-breakpoint
CREATE UNIQUE INDEX `one_host_time` ON `parties` (`owner`,`start`);--> statement-breakpoint
CREATE INDEX `starts` ON `parties` (`start`);