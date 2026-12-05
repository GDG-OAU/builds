CREATE TABLE `pending_role_grants` (
	`email` text NOT NULL,
	`role` text NOT NULL,
	`scope` text NOT NULL,
	`granted_by` text NOT NULL,
	`granted_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pending_role_grants_unique` ON `pending_role_grants` (`email`,`role`,`scope`);--> statement-breakpoint
CREATE INDEX `pending_role_grants_email` ON `pending_role_grants` (`email`);--> statement-breakpoint
CREATE INDEX `pending_role_grants_scope` ON `pending_role_grants` (`scope`);