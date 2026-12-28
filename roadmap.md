# Eğitmen katılımcı görünümü
- [x] Add a unified instructor participant directory with total count, full names/usernames, search, submission counts and pagination; verify 24 real participants across two pages, search, submissions tab and 375px layout.

# Klasik sınav soruları
- [x] Add written questions, private learner submissions and instructor scoring; nine validation/scoring tests and desktop/phone question controls passed.
- [ ] Verify successful written-answer submission and instructor assessment end-to-end — requires human Turnstile verification.

# Eğitmen sınavları
- [ ] Support both multiple-choice and applied project exams, with private GitHub submissions and instructor feedback.
- [ ] Add secure instructor-owned exam creation, editing and publishing in Exams, with learner participation and saved server-scored results.
- [ ] Verify scoring, permissions, instructor controls and phone layout.

# Eğitmen ve İK girişi
- [x] Add role-specific login choices; test approved-account destinations and verify access denial, normal dashboard access, URL persistence and phone layout in the browser.
- [ ] Add admin-only HR approval and removal; verify permission rules and the approval screen.

# Eğitim yayınlama
- [x] Add approved-instructor and admin course management, private MP4 uploads, a real course catalog and video player, and owner-only learner progress; verify draft creation, publishing, playback, access denial, cleanup and phone layouts.
- [ ] Verify a successful learner completion on the live domain — requires publishing and a human Turnstile challenge.

# Canlı açılış
- [x] Reproduce the signed-in dashboard failure on the published site and verify the current source fixes the hook-order crash; live deployment awaits publish approval.

# Functional content audit
- [x] Pro: replace illustrative plan, interview, project and CV panels with real account data and working tools.
- [x] Exams: remove sample results/statistics; persist server-scored attempts and real project submissions.
- [x] Competitions: persist applications and remove or connect nonfunctional leaderboard tabs.
- [x] Community: replace preview statistics/event wording with real counts and working registration.
- [x] Career: replace session-only demos with real jobs/applications or retire disconnected screens.
- [x] Projects: remove hard-coded views/likes and nonfunctional sorting; show only real portfolio metrics.
- [x] Verify changed flows, owner-only read policies and phone/desktop layouts; successful AI and write submissions still require a human Turnstile challenge.

# Lesson regressions
- [x] Fix Java 17 remote-compiler transient failures and add retry-policy tests.
- [x] Verify CSS 32 and React 5 with exact, equivalent and incorrect browser submissions.

# Reference redesign
- [x] Add H–M career and talent screens with real account activity counts, explicitly session-only example jobs/invitations/matching/exams, company role gate, consent preview and reports; verify admin interactions, four evidence/permission tests, and 375/768/1440px layouts. Real company sharing and recruiting integrations are not connected.
- [ ] Fix shared navigation and page layouts at phone/tablet widths; verify no horizontal overflow.
- [x] Add Community feed, persisted posts/comments/likes/saves, detail page and event registration; connect shared navigation.
- [x] Redesign Pro with clearly marked illustrative career panels, membership-gated previews and preserved checkout.
- [ ] Real AI code analysis — deferred by the user until model access is resolved.
- [ ] Verify Community and Pro interactions, permissions and desktop/mobile layouts — local preview client fails before hydration with a refresh-preamble error; successful writes also require a human Turnstile challenge on the allowed domain.
- [ ] Refresh the shared visual system and navigation to match uploaded references.
- [ ] Restyle landing/sign-in and dashboard while preserving auth, progress, rewards, and security.
- [ ] Verify desktop/mobile layouts and existing flows.
- [ ] Complete Projects, Exams, and Competitions: fix page errors, connect navigation, and verify their local interactions; stop after these three pages.

# Leaderboard period
- [x] Change leaderboard periods to the 15th-to-15th in Turkey time and restore current-period XP from recorded lesson rewards.
- [x] Update period labels and verify boundary tests and leaderboard results.

# Bot protection
- [x] Add fresh Turnstile verification to protected actions, with fail-closed server validation.
- [x] Reject fabricated lesson identities and locked lessons; make skips atomic.
- [x] Verify authenticated rejection, widget UI, and tests; document deployment requirements.
- [ ] Verify successful human claim on the allowed live domain — requires publishing and a human challenge completion.
- [ ] Protect direct Auth-provider calls — native CAPTCHA configuration is not exposed by available tools.
- [ ] Authoritative runtime/DOM/style grading and ad-completion receipts — require an external isolated grader and rewarded-ad provider.
# Username profile links
- [x] Connect dashboard and competition leaderboard usernames to existing permission-scoped profiles and verify signed-in navigation.
