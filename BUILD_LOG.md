## [2026-09-05 20:51:07 +05:30] — Captured dev server startup
**What broke / what was needed:** The project needed a recorded 15-second development startup check for both the client and server.

**What I changed:**
- DEV_LOG.txt — saved the complete output from the root concurrent dev command, including both startup commands and their reported URLs.
- BUILD_LOG.md — created this required history entry because the file did not exist.

**Why this approach and not an alternative:** Used the existing root `npm run dev` script so the client and server ran through the repository's configured concurrently workflow.

**How to verify it worked:** Run `npm run dev`; the client should report `http://localhost:5173/` and the API should report `http://localhost:3001`.

## [2026-09-05 21:07:13 +05:30] — Added authentication gate
**What broke / what was needed:** The dashboard was visible without a real authenticated session, and the app had no login or signup screen.

**What I changed:**
- client/src/components/AuthScreen.jsx — added a login/signup form that uses the existing AuthContext methods and shows loading and error states.
- client/src/App.jsx — removed the hardcoded local session and renders the dashboard only when a real user session exists.

**Why this approach and not an alternative:** Reused the existing authentication context so Supabase and local-development fallback behavior stay in one place.

**How to verify it worked:** Run `npm run dev` with Supabase variables set; the auth screen appears until sign-in succeeds, then the dashboard appears. Client lint and build should pass.

## [2026-09-05 21:18:24 +05:30] — Replaced fake dashboard metrics
**What broke / what was needed:** The dashboard showed readiness numbers, skill bars, and interview history that did not come from real interview data.

**What I changed:**
- client/src/App.jsx — removed the fake readiness score, skill progress bars, and recent interview records, replacing them with honest empty-state messages.

**Why this approach and not an alternative:** Kept the existing panel and row styling while removing fabricated data, without adding data fetching before it is available.

**How to verify it worked:** Run the client and open the dashboard; readiness should say `No interviews yet`, and Recent interviews should explain that completed results will appear after starting an interview.

## [2026-09-05 21:39:06 +05:30] — Added resume upload extraction
**What broke / what was needed:** All practice buttons opened an unimplemented teaser, and resumes could only be pasted into the materials form.

**What I changed:**
- client/src/App.jsx — routed all three practice buttons to the materials modal and added a PDF/DOCX upload control that pre-fills the existing resume textarea.
- server/src/routes/intake.js — added an authenticated multipart endpoint with file-size/type validation and PDF/DOCX text extraction errors.
- server/package.json — added `pdf-parse`, `mammoth`, and `multer` dependencies for resume extraction and multipart parsing.
- package-lock.json — recorded the installed dependency versions and transitive packages.

**Why this approach and not an alternative:** Reused the existing materials modal and auth token, so uploaded text follows the same review-and-save flow as pasted text.

**How to verify it worked:** Run `npm run dev`, open any practice button, choose a PDF or DOCX resume, and confirm extracted text appears in Resume text before saving.

## [2026-09-05 22:08:40 +05:30] — Added interview question generation API
**What broke / what was needed:** The app had saved resume/job analysis data but no API to turn it into a new interview session with questions.

**What I changed:**
- server/src/routes/interview.js — added a protected endpoint that reads the user’s analyzed materials, generates five questions, validates them, creates a session row, and returns the session ID and questions.
- server/src/services/interviewService.js — added the isolated Azure OpenAI prompt, strict JSON schema, and runtime question-shape validation.
- server/src/server.js — mounted the new `/api/interview` router.
- supabase/migrations/20260905000000_create_interview_sessions.sql — added the owner-scoped interview sessions table, RLS policies, grants, trigger, and index.

**Why this approach and not an alternative:** Kept generation separate from the existing analysis service so current analysis, intake, and auth logic remain unchanged.

**How to verify it worked:** Apply the migration, authenticate, complete material analysis, then POST `/api/interview/generate-questions`; expect `201` with `sessionId` and five mixed-category questions.

## [2026-09-05 22:59:57 +05:30] — Fixed interview response schema shape
**What broke / what was needed:** Azure rejected the interview question response schema because its root was an array instead of the object shape required by structured outputs.

**What I changed:**
- server/src/services/interviewService.js — wrapped the questions array under a required `questions` property and updated parsing and validation to use that nested array.

**Why this approach and not an alternative:** Kept the route’s returned API shape unchanged while adapting only the Azure response contract.

**How to verify it worked:** Run the interview generation request after analysis; Azure should accept the schema and the API should return `sessionId` plus five questions.

## [2026-09-05 23:56:12 +05:30] — Added typed-answer interview room
**What broke / what was needed:** Users could generate interview questions but had no frontend room to answer them one at a time.

**What I changed:**
- client/src/components/InterviewRoom.jsx — added the one-question-at-a-time room, 60-second timer, typed answers, automatic/manual advance, client-side answer state, and completion screen.
- client/src/App.jsx — added the post-analysis Proceed to interview room action and passes the generated session ID/questions into the room.
- client/src/App.css — added responsive room and completion-screen styling using the existing visual language.

**Why this approach and not an alternative:** Kept answers in client state as requested and reused the existing question-generation endpoint without changing backend behavior.

**How to verify it worked:** Complete analysis, click `Proceed to interview room`, type an answer, and click `Next question`; the timer should reset, and the final question should show the completion screen.
