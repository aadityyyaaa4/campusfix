import {
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/** Core user table backing the supplied Manus OAuth flow. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const colleges = mysqlTable(
  "colleges",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 180 }).notNull(),
    slug: varchar("slug", { length: 80 }).notNull(),
    createdByUserId: int("createdByUserId").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({ slugUnique: uniqueIndex("colleges_slug_unique").on(table.slug) })
);

export type College = typeof colleges.$inferSelect;

export const collegeStaff = mysqlTable(
  "college_staff",
  {
    id: int("id").autoincrement().primaryKey(),
    collegeId: int("collegeId").notNull(),
    userId: int("userId"),
    email: varchar("email", { length: 320 }).notNull(),
    role: mysqlEnum("role", ["manager", "staff"]).default("staff").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    collegeEmailUnique: uniqueIndex("college_staff_email_unique").on(table.collegeId, table.email),
    userIdx: index("college_staff_user_idx").on(table.userId),
  })
);

export type CollegeStaffMember = typeof collegeStaff.$inferSelect;

export const issueCategories = [
  "wifi",
  "facilities",
  "cleanliness",
  "safety",
  "classroom",
  "other",
] as const;
export const issueUrgencies = ["low", "medium", "high"] as const;
export const issuePriorities = ["low", "medium", "high", "urgent"] as const;
export const issueStatuses = ["open", "in_progress", "resolved"] as const;
export type IssueCategory = (typeof issueCategories)[number];
export type IssueUrgency = (typeof issueUrgencies)[number];
export type IssuePriority = (typeof issuePriorities)[number];
export type IssueStatus = (typeof issueStatuses)[number];
export type IssueActor = "student" | "staff" | "system";

export const campusIssues = mysqlTable(
  "campus_issues",
  {
    id: varchar("id", { length: 32 }).primaryKey(),
    collegeId: int("collegeId"),
    category: mysqlEnum("category", issueCategories).notNull(),
    location: varchar("location", { length: 160 }).notNull(),
    description: text("description").notNull(),
    urgency: mysqlEnum("urgency", issueUrgencies).default("medium").notNull(),
    priority: mysqlEnum("priority", issuePriorities)
      .default("medium")
      .notNull(),
    status: mysqlEnum("status", issueStatuses).default("open").notNull(),
    assignedTeam: varchar("assignedTeam", { length: 120 }),
    feedback: varchar("feedback", { length: 500 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
    resolvedAt: timestamp("resolvedAt"),
    expectedResolutionAt: timestamp("expectedResolutionAt"),
  },
  table => ({
    statusIdx: index("campus_issues_status_idx").on(table.status),
    updatedIdx: index("campus_issues_updated_idx").on(table.updatedAt),
    collegeStatusIdx: index("campus_issues_college_status_idx").on(table.collegeId, table.status),
  })
);

export type CampusIssue = typeof campusIssues.$inferSelect;
export type InsertCampusIssue = typeof campusIssues.$inferInsert;

export const campusIssueUpdates = mysqlTable(
  "campus_issue_updates",
  {
    id: int("id").autoincrement().primaryKey(),
    issueId: varchar("issueId", { length: 32 }).notNull(),
    actorRole: mysqlEnum("actorRole", ["student", "staff", "system"]).notNull(),
    status: mysqlEnum("status", issueStatuses).notNull(),
    note: varchar("note", { length: 1000 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    issueIdx: index("campus_issue_updates_issue_idx").on(table.issueId),
    createdIdx: index("campus_issue_updates_created_idx").on(table.createdAt),
  })
);

export type CampusIssueUpdate = typeof campusIssueUpdates.$inferSelect;
