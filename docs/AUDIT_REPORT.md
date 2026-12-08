# Audit report

**Controlled sample-data demonstration, not production accepted.** Open High and Medium findings remain. The requested audit loop is not clean; do not use this version to determine actual tax eligibility or handle real client data. An unexecuted full audit does not establish absence of Critical issues.

## Confirmed repairs

| ID | Area / severity | Defect and fix | Evidence / status |
|---|---|---|---|
| A-01 | Seed/workspace — High | Regeneration used new IDs and left orphaned periods. Seed now reuses stable `(org_id,email)` IDs; authorized partner-scoped demo resets repaired joins. | Closed for observed defect. Actual HTTP:32 Sahyadri/18 Kaveri/8 assigned associate clients. `evidence/api-smoke.json`. |
| A-02 | Kannada query — High | Orphaned client made seeded token404. Stable IDs repaired relation. | Closed for observed defect. Actual Kannada query/upload/exception smoke and screenshot. |
| A-03 | Invitation — High | Added public expiring acceptance page/API, target-firm membership, replay rejection; fixed ambiguous membership SELECT. | Core path closed. Real invite and replay checks pass. Race safety remains A-12. |
| A-04 | Public upload — High | Added token-derived scope, allowlisted20MB private files, authorized downloads and linked exception evidence; validate answer before persistence. | Core path closed. Kannada reply/file, exception note, unauth401/staff200 pass. Full abuse/atomicity audit remains open. |
| A-05 | Import runtime — High | Observed sample500: legacy table lacked `content_blob`. Guarded additive0002 migration upgrades without deleting rows. Failed request had already inserted the purchase. | Original defect closed. Recovery201/skipped1; fresh synthetic import201/imported1 and duplicate201/skipped1. Malformed-row coverage remains A-11. |
| A-06 | Role/locks — High | Associate resolution, locked rule/import writes and reprepare bypass tightened. Exception resolution and firm-wide rule writes now manager/partner-only; rules exclude locked periods. | Scoped fix with regression tests. Full transactional lock proof/reopen flow remains open. |
| A-10 | Design lint — Low | Broad scan flagged unused template showcase. Scoped to first-party UI. | Static lint passes; not rendered conformance. |

## Open findings and exact next steps

| ID | Area / severity | Issue | Exact next step |
|---|---|---|---|
| A-07 | Matching — **High** | Pure normalized supplier/invoice/date/tolerance matching is not full weighted/Jaro–Winkler scoring, PAN/GSTIN mismatch, credit-note separation, tax-field deltas or exception generation. Pair display amounts need review. | Implement Section9.2 services and immutable source evidence; fixture-oracle all statuses/tax heads and decided-pair reruns. |
| A-08 | Worksheet/export — **High** | Two-row ITC illustration places total tax in IGST and zeroes other heads. Full Table3.1/Table4, blocked credit/reversals, persisted versions/lock snapshots and hand-check missing. Export is not full worksheet. | Build typed tax-head engine, versioned source traces, approved snapshots, aligned view/export; independently hand-check complete month. |
| A-09 | Fixture depth — **High** |32/18 roster but sparse rows/all-exact latest seed; not designed82/9/4/3/2 mix. Four tiny CSVs replace real three-client CSV/XLSX/PDF/portalJSON files;40 rules and60–120 queries missing. | Generate requested deterministic volumes/files, import through pipeline, assert mix/totals. No destructive live reset without authorization. |
| A-11 | Imports/bank — **High** | No saved mappings/SSE/500-row transactions; PDF returns unsupported layout; nested portalJSON unsupported; bank/sales dedupe and worker timeouts missing. Malformed input remains incompletely covered. History/payment links/exceptions missing. | Dedicated parser/mapping/workers, realistic fixtures, fingerprints and atomic batches/SSE; complete client/history precedence/payment links. |
| A-12 | Security/reliability — **High** | Multi-step token/import/query/transition writes and locks not fully atomic; sliding sessions/common-password rejection, complete audit before/after/request IDs, graceful shutdown/env validation incomplete. Process rate limits not durable across instances. | Transactions/atomic claims and race tests, centralized policies, durable throttling, env/audit/session lifecycle; full role/expiry/file abuse suite. |
| A-13 | Jobs/calendar — **High** | Required reminders/7amIST snapshots/7,3,1-day notifications/outbox worker/job_runs absent. Calendar basic3B only, without full QRMP/extensions. | Durable job claims/run records and schedule callbacks; quiet hours/max3 reminders, full configurable rules and clock/idempotence tests. |
| A-14 | Accessibility/design — **High** | No complete viewport/theme/empty/stress matrix, axe, screen reader, keyboard manual matching/review triage or visual regression. Six captures are representative only. | Execute Section13 matrix including Kannada/Hindi,50k rows, huge/zero money; fix and capture before/after evidence. |
| A-15 | Performance/release — **High** | CWV/Lighthouse/2k-line<2s/initial-request JS/60fps not verified. Local HTTP is not deployed fresh-browser E2E. | Measure exact Section14 budgets on mobile/published origin; full deployed onboarding/multi-user close. |
| A-16 |3D/story/motion — **Medium** | Scene252–254KBgzip exceeds220; runtime removed. Generated poster is not scene-rendered. Static cards replace pinned story; matching motion reduced scope. | Optimize/lazy-load allowed surfaces, pinned/reduced-motion story and complete matching moment; record/profile actual60fps. |
| A-17 | Role UX/report depth — **Medium** | Safer rule API restriction leaves associate creation incomplete; several settings/report/admin/job interactions remain shallow. | Client-scoped associate rules/role-aware controls; complete field/template/settings/report endpoints against brief. |

## Interpretation

TypeScript,41 unit/mock tests, scoped token lint and build pass do not clear open findings. Actual smoke checks create only synthetic demo rows and send no real messages; they do not prove all role/tenant paths, concurrency, or deployed acceptance. Keep complete criteria unchecked until proven.

## Read-only integration review

An independent source-only review confirmed raceable reset token consumption, fixed-expiry sessions without sliding/revoke-other-session controls, missing per-mutation audit records (query remind/close, rule toggle, bank category), and staff import sniffing/rate/worker limits. These remain within A-11/A-12. It also found that closed queries were still readable through public GET; GET now returns404 without content and is regression-tested. The HTTPS SameSite=None difference is intentional for embedded Preview, with the required mutation header; it is recorded rather than claimed to match the original Lax sentence.

## App-wide dummy-data follow-up — 3 December 2026

The additive `db:seed-all` command improves coverage across implemented modules without resetting clients, passwords, decisions or locked periods. Section 3.1 sales summaries aggregate explicit per-head source fields. Sample CSV documents contain real private bytes and are labelled uploaded/seeded, not pipeline runs. Review states and six admin job examples are explicitly illustrative; no scheduler was added or run. The credentials handoff is `DUMMY_DATA_README.md`.

This does not close the original fixture-mix, seven-month transaction-volume, matching, complete ITC/3B/export/versioning, transactional import/auth, real background-job, accessibility, motion or performance findings. Older locked periods remain deliberately sparse. Local HTTP checks are not fresh deployed-browser acceptance. Publication and owner-private access remain separate from the shared data load.

## Scoped product-video repairs — 4 December 2026

| ID | Area / severity | Confirmed issue and fix | Evidence / status |
|---|---|---|---|
| V-01 | Film privacy — High | Final-frame review found an unrelated non-demo workspace identity in the administration capture. Apply a strong deterministic blur to only that row; protect the preliminary upload under private review storage, remove its public source, and use a new immutable redacted asset. No organisation records are changed. | Closed for this recording. Redacted closing frame inspected; retired public object access ends in 403 and private gateway in 404. `product-video/capture-evidence.json`, `preliminary-media-protected.json`, `evidence/product-video-closing-redacted.png`. |
| V-02 | Chapter accessibility — High | Axe reported serious `label-content-name-mismatch` because a redundant aria-label did not retain the exact visible title/time label. Native buttons now use their visible text as the accessible name; preserve aria-current and named group. | Closed for this section. Pre-fix result retained in `evidence/product-video-browser-before-fix.json`; final scoped axe has zero serious/critical findings and source regression coverage passes. |
| V-03 | Mobile recovery / touch targets — Medium | The 360px error screenshot partly clipped the download action. Expand only the error-state media height, retain safe overflow fallback, and give summary/footer/recovery actions 44px minimum touch height. | Closed for the observed layout. Final browser checks measure full recovery-button containment and touch heights; `evidence/product-video-mobile-error.png` visually confirms both complete actions. |

The original A-07–A-17 production findings remain open. The film is an honest controlled-demo walkthrough, not a claim of complete tax correctness, executed jobs, whole-app WCAG compliance or production acceptance.
