# CampusFix Implementation Plan

## Product direction

CampusFix is a responsive campus issue reporting platform. Students submit a campus report, receive a hard-to-guess tracking ID, and follow status/history. Authorized staff triage a college-specific queue, assign a team, add notes, set a target resolution estimate, and mark work resolved. The app records the actual elapsed resolution time automatically. A visible animated lifecycle connects submission, triage, work in progress, and resolution.

## Multi-college architecture

Use one managed application and database with strict logical tenant isolation, not one physical server per college. Each institution has its own college record/slug; every issue belongs to one college. Public submission and tracking are scoped to the selected college. Staff membership is college-scoped and checked server-side for every report, activity, update, and analytics query. The current platform owner/admin can provision a college and add authorized staff by institutional email; invited staff must authenticate through the real Manus OAuth session with that email. No college data is exposed through a global public listing of reports. This architecture is easier to operate than per-college servers while still keeping college records separate within CampusFix. A truly separate installation/server can be considered later if a college has contractual or data-residency requirements.

## Implementation approach

- Preserve the current React/Vite, Express/tRPC, Drizzle/MySQL stack, existing port-3000 runtime, and real Manus OAuth.
- Additive migration: create `colleges` and `college_staff`; add a nullable `collegeId` plus `expectedResolutionAt` to existing reports to preserve existing rows. Every new report requires a valid active college. Existing records are not deleted, guessed into a college, or seeded.
- Keep anonymous student reporting, but require a college slug for submit, track, reopen, and feedback. Verify the slug and report's college match in each operation.
- Enforce campus membership in backend procedures, not only UI filters. Only the platform admin can provision tenants and invite staff. College managers and authorized members can access only their memberships; scoped queue and analytics queries require the selected college.
- Staff enter a proposed resolution time in hours. The backend stores an explicit target timestamp, records estimate changes in activity history, and records actual completion time when status becomes resolved. Student tracking displays the ETA and the actual time-to-resolution when available.
- Create a reusable animated lifecycle component and place it on the student hero and tracking page. Use lightweight CSS motion, restrained durations, and `prefers-reduced-motion`; keep clear static statuses for assistive technology.
- Update route manifest, README, and TODO; run TypeScript, existing tests, production build, database migration, and read-only HTTP/access-control checks. Do not seed or clear shared production data.

## Structure

- `client/src/pages/`: report, tracking, and college-scoped staff experience.
- `client/src/components/`: reusable progress flow visualization.
- `server/routers.ts`: public tenant-scoped student routes, platform-admin institution provisioning, and membership-protected staff routes.
- `server/db.ts`: pooled Drizzle queries constrained by `collegeId`, college membership, ETA, and actual timing.
- `drizzle/schema.ts` and `drizzle/`: additive college/membership/report migration.
- `client/public/manus-routes.json`: application routes.

## Design extension

Retain the Civic Operations Console design: calm civic-service software with navy and blue-gray surfaces, cobalt actions, amber attention, and green completion. Upgrade the static steps into a flowing animated signal line with illuminated milestones and a travelling pulse, plus a matching dynamic progress rail on tracking pages. The motion must communicate report state rather than act as decoration, remain legible on mobile, and stop/reduce under reduced-motion preferences. Tenant identity is visible as a college badge and selector, not a separate branding system per school.

## Assumptions and constraints

- “Separate server per college” is interpreted as a separate, access-controlled college workspace within one shared CampusFix deployment. This is the practical MVP; it is not physical/server isolation.
- Only the existing platform admin can initially provision colleges and authorize staff emails. Self-service public college creation is intentionally not enabled, to prevent tenant squatting and unauthorized access.
- Students submit without accounts or personal details; tracking requires both the tracking ID and the college selection/slug.
- CampusFix is not an emergency dispatch service. AI remains optional and outside the core flow.
- Never seed or clear the shared managed database. The existing migration is additive; retain any records already present.
- Keep the Manus-managed repository canonical and do not connect GitHub unless the owner later asks.
