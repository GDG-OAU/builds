CREATE TABLE `submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`team_id` text NOT NULL,
	`submitted_by_user_id` text NOT NULL,
	`project_name` text NOT NULL,
	`about` text NOT NULL,
	`why` text NOT NULL,
	`partner_integration` text NOT NULL,
	`live_url` text NOT NULL,
	`presentation_url` text NOT NULL,
	`github_url` text,
	`screenshot_key` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`submitted_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `submissions_event_team` ON `submissions` (`event_id`,`team_id`);