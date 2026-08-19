# PrepPilot Implementation

## Milestones
- [x] M1 - Initialize JavaScript React + Express workspace
- [x] M2 - Ship first dashboard vertical slice
- [x] M3 - Add Supabase-ready authentication shell
- [x] M3.1 - Add Supabase user profile persistence
- [x] M4.0 - Add resume/JD text intake persistence
- [x] M4.1 - Add Azure-independent structured AI analysis contract
- [ ] M4 - Add resume/JD file ingestion and live Azure AI analysis
- [ ] M5 - Add interview configuration and adaptive session state
- [ ] M6 - Add direct Blob recording upload and async processing
- [ ] M7 - Add Speech transcription, evaluation, reports, and weakness tracking

## Tasks
### M1 - Workspace
- [x] T1.1 - Create Vite React client in `client/`
- [x] T1.2 - Create Express server in `server/`
- [x] T1.3 - Add root workspace scripts and dependency management

### M2 - Dashboard slice
- [x] T2.1 - Replace generated Vite demo with PrepPilot dashboard shell
- [x] T2.2 - Add responsive navigation, progress surface, recent interviews, and launch modal
- [x] T2.3 - Wire dashboard system status to `/api/health`
- [x] T2.4 - Add first visual direction: editorial utility, teal/coral/mustard palette, Manrope + Space Grotesk typography

### M3 - Authentication shell
- [x] T3.1 - Add Supabase client configuration and `.env.example`
- [x] T3.2 - Add session provider with persisted sessions and auth state changes
- [x] T3.3 - Add local development auth adapter when Supabase credentials are absent
- [x] T3.4 - Protect dashboard behind sign-in and add sign-out action
- [x] T3.5 - Add `profiles` migration and authenticated profile API
- [x] T3.12 - Load persisted profile data into the dashboard when Supabase auth is configured
- [x] T3.13 - Add profile onboarding editor from dashboard Settings

### M4.0 - Candidate intake
- [x] T4.1 - Add RLS-protected candidate document and job description tables
- [x] T4.2 - Add authenticated `GET/PATCH /api/intake` routes
- [x] T4.3 - Add dashboard intake prompt and editor modal
- [x] T4.4 - Validate text limits and pending analysis states
- [x] T4.5 - Deploy and verify migration `20260819001000`

### M4.1 - Structured AI analysis
- [x] T4.6 - Add Azure OpenAI SDK and secret-free environment placeholders
- [x] T4.7 - Add strict JSON Schema analysis service for resume/JD matching
- [x] T4.8 - Add protected `POST /api/analysis/run` endpoint
- [x] T4.9 - Persist analysis results and processing/failure states
- [x] T4.10 - Add dashboard Analyze with AI action and status feedback

### M3.5 - Supabase project connection
- [x] T3.6 - Install official `supabase/agent-skills` package
- [x] T3.7 - Initialize Supabase CLI metadata
- [x] T3.8 - Add server/client environment examples without committing secrets
- [x] T3.9 - Add initial RLS-protected `profiles` migration
- [x] T3.10 - Authenticate CLI and link remote project `ksmtnzejmdnmebqobkoq`
- [x] T3.11 - Push and verify migration against the remote project

## Risks
- R1 - Dashboard data is currently static · mitigation: replace with authenticated API queries after Supabase integration.
- R2 - The launch action is a UI-only modal · mitigation: implement interview configuration and session creation as the next vertical slice.
- R3 - External font loading can affect first paint · mitigation: self-host selected fonts or add a resilient local fallback before production.
- R4 - Vite dev proxy is local-only · mitigation: define production API origin and deployment routing in the deployment milestone.
- R5 - Local auth is intentionally not a production identity system · mitigation: require both Supabase environment variables in production CI/deployment checks.
- R6 - Remote CLI linking requires a Supabase personal access token · mitigation: run `npx supabase login` in a normal interactive terminal and enter the token directly there.
- R7 - Local migration verification requires Docker/Postgres · mitigation: start Docker, run `npx supabase start`, then run the migration checks.
- R8 - Express profile routes require server-side Supabase configuration · mitigation: provide `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `server/.env`; never use service-role keys in the browser.
- R9 - Intake currently stores pasted text, not raw files · mitigation: add Azure Blob direct uploads with MIME/size validation before file ingestion.
- R10 - Azure analysis remains key-gated · mitigation: add `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, and `AZURE_OPENAI_DEPLOYMENT` only through local/deployment secret stores.

## Verification
- [x] Dependencies installed with `npm install` and zero vulnerabilities reported.
- [x] Frontend production build passes: `npm run build`.
- [x] Frontend lint passes: `npm run lint`.
- [x] Editor diagnostics report no errors in touched source files.
- [x] API health smoke test passes: `GET http://localhost:3001/api/health`.
- [x] API error contract smoke test passes for an unknown route.
- [x] Vite development server starts at `http://localhost:5173/`.
- [x] Authentication slice builds and lint is clean with no Fast Refresh warnings.
- [x] Frontend runtime smoke test returns the Vite app shell at `http://localhost:5173/`.
- [x] Supabase CLI installed through `npx` at version `2.115.0`.
- [x] Supabase local config initialized at `supabase/config.toml`.
- [x] Supabase skill installation completed with 0 automated Socket alerts; Snyk reported medium risk for the Supabase skill package and low risk for Postgres best practices.
- [x] Application lint/build pass after Supabase server configuration.
- [x] Remote CLI link verified: project `ksmtnzejmdnmebqobkoq` is `ACTIVE_HEALTHY` in `ap-northeast-2`.
- [x] Remote migration verified: local and remote `20260819000000` entries match.
- [x] Profile API rejects unconfigured server access with explicit `AUTH_NOT_CONFIGURED` response.
- [x] Profile-aware dashboard passes lint and production build.
- [x] Profile editor UI passes lint and production build.
- [x] Intake endpoint rejects unauthenticated access safely.
- [x] Intake migration `20260819001000` matches remote Supabase migration history.
- [x] Intake UI passes lint, production build, and editor diagnostics.
- [x] Azure-independent analysis service and route pass editor diagnostics.
- [x] `openai` SDK installed with `npm install` and no reported vulnerabilities.
- [x] Analysis UI passes lint and production build without Azure credentials.
- [ ] Browser accessibility and responsive walkthrough.
- [ ] Integration tests for authenticated user-owned resources.

## Rollout
1. Keep the dashboard slice local while provider credentials are configured.
2. Add Supabase-backed authentication and replace static dashboard data behind an API contract.
3. Validate interview creation and processing states in staging.
4. Enable cloud media and AI processing with spend caps, observability, and deletion controls.

## Notes
- MVP remains JavaScript-only with React, Express, Supabase, Azure OpenAI, Azure Speech, and Azure Blob Storage.
- No Next.js, TypeScript, microservices, Kubernetes, or large media proxying were introduced.
- The first UI slice intentionally proves the product's improvement-loop language before building the costly AI/media workflow.

## Review Summary
**Shipped:** Vite React workspace, Express health endpoint, responsive PrepPilot dashboard, navigation state, interview launch modal, API status indicator, Supabase-ready session provider, local auth fallback, sign-in/sign-up form, protected dashboard, sign-out action, Supabase CLI metadata, server/client environment templates, server Supabase client, RLS-protected profiles migration, authenticated profile API, profile-aware dashboard identity, profile onboarding editor, candidate intake tables, intake API, resume/job-description editor, Azure OpenAI adapter, strict analysis schema, protected analysis route, and analysis status UI.

**Verification:** `npm install` succeeded with 0 vulnerabilities; client build and lint passed with no warnings; editor diagnostics are clean; Supabase CLI `2.115.0` lists project `PrepPilot` as `ACTIVE_HEALTHY` and linked; remote migrations `20260819000000` and `20260819001000` match local; protected profile/intake routes return explicit auth configuration errors without server env; analysis remains key-gated; Vite app shell smoke test passed on port 5173.

**Lessons learned:** The current Vite CLI required the explicit `npx create-vite@latest client --template react --no-interactive` form. A first CSS edit exposed stray patch markers, caught immediately by the build minifier and repaired in the same slice.

**Remaining debt:** Dashboard metrics and interview history remain static, Azure variables must be populated for live analysis, pasted intake has no file upload yet, no Azure Blob upload layer, no Tailwind utility layer yet, no tests beyond smoke checks, and no browser-level visual regression coverage.
