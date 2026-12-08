# CampusFix — Campus Issue Reporting

CampusFix is a campus operations web app for reporting infrastructure and service problems, following progress, and closing the loop between students and campus teams.

## How it works

1. Students choose an onboarded college, category and urgency, then enter a location and description. No student account is required.
2. CampusFix saves the report under that college and returns a random tracking ID. Students track it using both the ID and college workspace.
3. A live status rail shows Reported → In progress → Resolved. Authorized staff can set an estimated number of hours to resolution; the resulting target is visible to students.
4. When staff mark a report resolved, the resolution timestamp is saved and the actual elapsed time from submission is shown to students and included in that college's analytics.
5. College staff can search and update only their college's queue, assign a team, set priority, add notes, and resolve or reopen reports. Students can reopen resolved issues and leave feedback.

CampusFix is an operational MVP, not an emergency-response service. For immediate danger, contact campus security or local emergency services directly.

## College workspaces and access

Colleges share one CampusFix deployment and managed MySQL database. This MVP provides **logical tenant isolation**, not a separate physical server per college: issue queries and staff analytics are scoped by college ID, and staff endpoints verify authenticated college membership on the server. The platform administrator provisions colleges; a college manager authorizes staff email addresses. Invited staff must sign in with OAuth using the authorized email. Public college creation is not available.

The college chooser is populated with 78 engineering/technology institutes whose individual institute-summary pages list District=Pune in the Maharashtra CET Cell's A.Y. 2025–26 CAP roster. All 372 institutes in that roster were checked; no non-Pune district entries were included. The directory is complete for that specific CAP roster, but does not claim to include non-CAP providers, every AICTE-approved institute, or diploma programs. Its source and scope are documented in `pune-engineering-research.md` and `data/pune-engineering-colleges-2025-26.json`.

Directory presence does not authorize college staff. The platform administrator must separately authorize staff email addresses for their college before staff can sign in. No staff membership is created by the directory import.

Existing report rows were preserved and left unassigned when the additive tenant migration was applied. The existing one report remains unassigned; it is not guessed into a college. An administrator must decide whether/how to associate any legacy report.

## Technology

- React, Vite, TypeScript, Tailwind CSS, Wouter, Lucide
- Express, tRPC and Zod
- Managed MySQL and Drizzle ORM
- Manus OAuth for staff authentication
- CSS lifecycle animation supports `prefers-reduced-motion`

AI is not required for the MVP. Deterministic triage keeps classification and safety decisions reviewable by campus staff.

## Development and checks

```bash
pnpm install
pnpm dev
pnpm check
pnpm test
pnpm build
```

The tenant/timing changes have a generated additive migration at `drizzle/0002_third_tag.sql`, which has been applied. The shared database previously contained one report; it remains preserved with no college assignment. Development and the deployed app share that database. Do not use destructive resets or insert test records into the shared database.

## Deployment and handoff

The current deployment is <https://campusfix-7xjm3mpn.manus.space>. Its confirmed visibility is owner-only; it is not yet available to public visitors. Code changes in this workspace are not live until saved and explicitly published. GitHub has not been connected, following the owner's instruction.

No custom domain is connected. Domain configuration needs an exact registered hostname and proof of DNS control; do not represent DNS targets as already configured. The app runs as one shared service/database rather than per-college servers.
