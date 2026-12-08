CREATE TABLE `campus_issue_updates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`issueId` varchar(32) NOT NULL,
	`actorRole` enum('student','staff','system') NOT NULL,
	`status` enum('open','in_progress','resolved') NOT NULL,
	`note` varchar(1000) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `campus_issue_updates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `campus_issues` (
	`id` varchar(32) NOT NULL,
	`category` enum('wifi','facilities','cleanliness','safety','classroom','other') NOT NULL,
	`location` varchar(160) NOT NULL,
	`description` text NOT NULL,
	`urgency` enum('low','medium','high') NOT NULL DEFAULT 'medium',
	`priority` enum('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
	`status` enum('open','in_progress','resolved') NOT NULL DEFAULT 'open',
	`assignedTeam` varchar(120),
	`feedback` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`resolvedAt` timestamp,
	CONSTRAINT `campus_issues_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `campus_issue_updates_issue_idx` ON `campus_issue_updates` (`issueId`);--> statement-breakpoint
CREATE INDEX `campus_issue_updates_created_idx` ON `campus_issue_updates` (`createdAt`);--> statement-breakpoint
CREATE INDEX `campus_issues_status_idx` ON `campus_issues` (`status`);--> statement-breakpoint
CREATE INDEX `campus_issues_updated_idx` ON `campus_issues` (`updatedAt`);