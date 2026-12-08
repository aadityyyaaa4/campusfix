CREATE TABLE `college_staff` (
	`id` int AUTO_INCREMENT NOT NULL,
	`collegeId` int NOT NULL,
	`userId` int,
	`email` varchar(320) NOT NULL,
	`role` enum('manager','staff') NOT NULL DEFAULT 'staff',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `college_staff_id` PRIMARY KEY(`id`),
	CONSTRAINT `college_staff_email_unique` UNIQUE(`collegeId`,`email`)
);
--> statement-breakpoint
CREATE TABLE `colleges` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(180) NOT NULL,
	`slug` varchar(80) NOT NULL,
	`createdByUserId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `colleges_id` PRIMARY KEY(`id`),
	CONSTRAINT `colleges_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
ALTER TABLE `campus_issues` ADD `collegeId` int;--> statement-breakpoint
ALTER TABLE `campus_issues` ADD `expectedResolutionAt` timestamp;--> statement-breakpoint
CREATE INDEX `college_staff_user_idx` ON `college_staff` (`userId`);--> statement-breakpoint
CREATE INDEX `campus_issues_college_status_idx` ON `campus_issues` (`collegeId`,`status`);