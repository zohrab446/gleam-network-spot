<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Protected interactive server functions use per-action Turnstile middleware; verify tokens on every request and never cache successful verification, so login cannot authorize later automation.
- Public Turnstile configuration exposes only the widget site key; verification secrets stay inside server handlers.
- Lesson identities and progression are validated against the shared catalog; skips debit energy and write progress in one locked database transaction to prevent free skips.
- Server source checks reuse canonical lesson patterns, but runtime/DOM/style grading stays isolated in the browser until an external sandbox grader is provisioned; never execute submitted code in the app worker.
- Leaderboard award, streak rollover, and ranking SQL share leaderboard_period_start; UI uses the matching Istanbul date-only helper to keep period boundaries consistent.

- Redesign pages use the shared QuestNavigation and semantic theme tokens; user-facing metrics come from persisted records and unavailable capabilities use honest empty states rather than sample results.
- ProWorkspace derives learning plans from real progress; interview and CV feedback is generated per submission, with no illustrative scores presented as account results.
- Pro AI code analysis runs in a Pro-checked, fresh-Turnstile server function using a retention-policy-allowed gateway model; submitted code is only read by the model, never executed.
- Roles live in public.user_roles (app_role enum) checked via has_role; admin-only writes (e.g. competitions) are enforced by RLS and a server-side has_role check, never client state.
- Private project covers are readable by their owner or signed-in viewers only when referenced by that owner's project; this preserves profile images without exposing unattached uploads.
- Career modules use real account evidence only as activity counts, never verified skill levels; company screens show real job applications and require a database-backed company/admin role, never browser-assigned roles.
- Exam attempts are scored on the server, and exam submissions and competition applications are written only by authenticated fresh-Turnstile server functions; direct table access is owner-read-only under RLS. Why: clients cannot fabricate results or applications.
- Site-wide English uses useT for new code; legacy hardcoded Turkish UI is translated client-side by src/lib/page-translator.ts from src/lib/en-dict.ts (mark user content data-no-translate). Why: whole-site EN without rewriting every page.
- Job postings live in public.job_postings; sirket accounts manage only their own rows, admins all (RLS + server has_role). Why: real listings managed by their owners.
- Job applications are real: PDF CVs in private job-cvs bucket (<uid>/<uuid>.pdf), public.job_applications readable by applicant and job owner/admin via can_manage_job; managers may update status only. Why: CVs are personal data.
- Community post reads require the caller's persisted profile; comment reads inherit their parent post's row-level visibility. Why: preserve member sharing without unconditional read policies.
- Courses are managed by their approved instructor owner or an admin through server-side has_role checks; MP4s stay in private course-videos storage and playback uses short-lived signed URLs only after enrollment and access checks. Why: instructors cannot edit each other's courses and private videos cannot be hotlinked.

- Instructor exams keep answer keys in service-only records; approved instructors manage their own exams, admins all, through role-checked fresh-Turnstile server functions. Learners receive questions without answers and only their own results; applied submissions are visible to their author and authorized exam managers. Why: prevent answer leakage, fabricated results and cross-instructor edits.
