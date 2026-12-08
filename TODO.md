# CampusFix TODO

## Student reporting and tracking — implementation and migration complete; runtime/onboarding verification open
- Students choose an onboarded college before submitting; submission and tracking requests carry that college scope, and an ID lookup is constrained to the selected college.
- Students can track status and activity, reopen a resolved issue, and optionally submit one feedback note after resolution.
- A visual status rail shows Reported, In progress, and Resolved with animated progress; it remains understandable at small viewport widths and honors reduced-motion preferences.
- Student tracking displays the staff-entered estimated resolution target and, after resolution, actual elapsed time from submission to resolution.

## Staff triage and timing — implementation and migration complete; runtime verification open
- Signed-in staff can access only colleges where their authenticated user ID or OAuth email is authorized; every queue, report detail, update, feedback history, and analytics query is server-verified and college-scoped.
- Staff can search reports, change status and priority, assign a team, and add student-visible progress/resolution notes.
- Staff can set or clear an estimated number of hours until resolution; the expected timestamp is stored and shown on student tracking pages.
- Marking a report resolved records the timestamp; actual elapsed time and average resolution analytics use submission-to-resolution duration.

## Separate college workspaces — implementation and additive migration complete; onboarding verification open
- The platform administrator provisions colleges; no unauthenticated public college creation exists.
- A college manager authorizes staff by email; authorized staff must OAuth-authenticate before access is granted.
- Every report belongs to a configured college; tenant scoping is enforced server-side and is not based solely on frontend selection.
- Workspaces are logically isolated in the existing shared app/database. Physical per-college servers are not provided by this MVP.
- Preserve legacy rows as unassigned; never guess the college or seed/clear production-shared data. Migration `drizzle/0002_third_tag.sql` is generated, inspected, and applied additively. The one existing report remains unassigned.

## Pune engineering and technology directory and chooser — directory seeded and database verified; interaction review complete
- Populate the college chooser only with engineering and technology institutions located in Pune district. Exclude Ahilyanagar, Nashik, other districts, and non-engineering college categories.
- Identify the academic-year and official roster used; do not claim broader completeness than the source supports. Verify district from official institute details rather than relying on university affiliation or name alone.
- The searchable college chooser works on student reporting, tracking, and staff workspace pages. Students must select a valid college before submitting; empty and no-match states are clear, and keyboard/outside-click interaction is supported.
- Seed directory entries idempotently without creating sample reports, changing the existing unassigned report, or granting staff authorization.

## Access control, documentation, and deployment — open
- Validate typecheck/build, route responses, and membership isolation without writing test data to the shared database; use the supported visual Preview workflow where available.
- Keep README and route manifest aligned with onboarding, isolation, estimates versus actual time, and deployment status.
- Preserve the deployed URL and owner-only visibility; do not republish unless explicitly requested. Do not connect GitHub. Custom domain requires the user's exact registered domain and DNS authority.
