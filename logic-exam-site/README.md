# 2027 Logic & Scientific Method I – Online Examination Portal

Sinhala, mobile-responsive single-page portal for students and teachers. The static frontend is hosted on GitHub Pages; the already-deployed Supabase Edge Function `exam-api` handles exam start, marking, submissions and teacher results.

## Project structure

- `index.html` – single-page portal with Student and Teacher entry points
- `app.js` – student examination flow (50 MCQs, 2 hours)
- `admin.js` – teacher dashboard, search, sorting, ranking and CSV export
- `portal.js` – navigation between the student and teacher areas
- `styles.css` – responsive desktop/tablet/mobile styling
- `questions.json` – 50 examination questions
- `assets/` – source examination paper pages for diagram-dependent questions
- `config.js` – Supabase URL and publishable key only
- `supabase/schema.sql` – database schema reference

## Configuration

`config.js` contains the Supabase project URL and publishable key. The publishable key is intended for browser use. Never add the Supabase service-role/secret key to this repository.

The Supabase Edge Function `exam-api` must already be deployed and have these server-side secrets configured:

- `EXAM_ACCESS_CODE`
- `TEACHER_DASHBOARD_CODE`

The function source contains the official answer key. Because this repository is public, the Edge Function source is deliberately excluded from this static website repository. Keep it in Supabase or a separate private source repository. Do not commit `supabase/functions/exam-api/index.ts` or any answer-key file to this public repository.

The function's custom access-code and attempt-token checks are used. The database tables should have RLS enabled, with no public/anon table policies; all database access should go through the Edge Function. The `service_role` must have the table permissions required by the function.

## Local testing

Serve the folder using VS Code Live Server (do not open `index.html` directly as a `file://` URL). Test student start, answer selection, final submission, teacher login, rankings, search and CSV export.

## GitHub Pages deployment

1. Upload the contents of this folder to the root of the `main` branch.
2. In GitHub, open Settings → Pages.
3. Under Build and deployment, select Deploy from a branch.
4. Select `main` and `/ (root)`, then Save.
5. Wait for the Pages deployment to finish. The site URL is shown in Settings → Pages.

## Security notes

- The publishable key is intended for browser use; it is not a secret.
- The answer key remains in the Supabase Edge Function, not in the public frontend or public GitHub source.
- The teacher code is checked server-side. For higher-stakes or larger-scale exams, use individual teacher authentication, rate limiting and stronger anti-abuse controls.
- GitHub Pages is static hosting and does not provide exam proctoring.
