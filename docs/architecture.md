# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Create one React page/component per route: Activities, Teams, Leaderboard, Workouts.
Use src/api/client.ts for every fetch and URL construction.
Centralize loading, empty, success, and error-state patterns.
- Logic tier decision: thin Express routes plus explicit service functions.
- Data tier decision: Mongoose schemas, shared database configuration, and a separate idempotent seed module
- Activity tracking approach: explicit reference validation, followed by service-level activity creation with computed points and occurredAt.
- Team management approach: persist team membership in Team.members, validate team input, and reconcile memberships as needed.
- Leaderboard approach: aggregate activity points by team, sort descending, and assign 1-based ranks.
- Workout suggestions approach: match workouts to the user’s fitness goal, using recent activity as a fallback, with a reason explaining each recommendation.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
--BEFORE npm run test:data --prefix octofit-tracker/backend failed: 1 test passed, 4 failed. The failures show missing required-field validation in the User, Team, Activity, and Workout models. The seed/idempotency test passed.
--After: Data-tier tests passed: 5/5.

- API command: `npm run test:api --prefix octofit-tracker/backend`
--BEFORE: npm run test:api --prefix octofit-tracker/backend failed: all 4 API tests failed.
Activity and team invalid-input requests returned 501 instead of 400.
The leaderboard was empty instead of returning ranked teams.
Workout suggestions lacked the expected explanatory reason.
--AFTER: API contract tests passed: 5/5.

- Frontend command: `npm test --prefix octofit-tracker/frontend`
--npm test --prefix octofit-tracker/frontend failed: all 15 tests failed.

The suite reports missing API data rendering and workout requests, plus missing loading, empty, and accessible error states across the four routes.
--Frontend tests: 5 passed, 11 failed. The Workouts tests passed. Remaining failures are in Activities, Teams, and Leaderboard: their data rendering and loading, empty, and error states are still missing.
--AFTER: Frontend tests passed: 20/20.

- Backend build command: `npm run build --prefix octofit-tracker/backend`
--Backend build passed: tsc --noEmit completed successfully.

- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
--Frontend build passed: TypeScript checking and Vite production bundling completed successfully.

- Final protected-contract check: `node .github/scripts/grade-step.mjs step5-final`
--Final grade passed after restoring the protected API and frontend contract test files.