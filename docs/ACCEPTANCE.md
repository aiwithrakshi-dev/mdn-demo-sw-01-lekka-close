# Acceptance status

**Not fully accepted.** The authoritative Section17 checklist requires verification on the deployed app and no open High/Medium audit findings. All boxes below remain unchecked unless that complete criterion is proven; scoped local evidence is described separately. This is not a claim that none of the underlying functions work.

- [ ] All seven demo accounts sign in to the right place; wrong passwords fail clearly; a sixth wrong attempt locks the account for15 minutes.
- [ ] A new firm sign-up completes onboarding and imports the sample files into its first client.
- [ ] Every route loads without console errors in light and dark at360px and1440px.
- [ ] The sample files import with correct counts; a file with bad rows reports each one clearly.
- [ ] Reconciliation of fixture months produces exactly the designed status mix; user decisions survive re-runs.
- [ ] Bank rules categorise as expected; Create rule applies to matching transactions.
- [ ] Every worksheet figure traces to source rows and totals match a hand check for one client.
- [ ] A Kannada query is answered with an upload at `/q/:token`, and the exception updates.
- [ ] Maker-checker holds: preparer cannot review; partner-only approval; Filed requires ARN.
- [ ] Cross-firm, cross-client and portal isolation hold (tests prove it).
- [ ] `lint:design` passes; style guide shows every token/component; visual regression passes.
- [ ] Reduced motion respected; matching/stamp60fps; live3D only in3 allowed surfaces, lazy, working fallback.
- [ ] Performance budgets and Lighthouse targets met.
- [ ] All tests pass; no open Critical/High/Medium findings; axe zero serious/critical.
- [ ] No Supabase/payment/filing/third-party database code or dependency.

## Evidence against the complete criteria

| Criterion | Actual evidence | Remaining to accept |
|---|---|---|
| Accounts/lockout | Actual7-account HTTP login and role-scoped reads; mock sixth-failure15min test. | Deployed fresh-browser destinations, failure UI and lockout. |
| Signup/onboarding | Pages/API foundation implemented. | Full fresh-firm first-import E2E. |
| Routes/themes |31-route source manifest;6 actual representative captures. | Complete requested viewport/theme/console matrix. |
| Imports | Sample CSV recovery201; fresh insertion/duplicate evidence; row-error checks. | Real three-client multi-format catalog, all bad-row/layout cases, saved mapping/progress/batches. |
| Reconciliation | Pure normalized one-to-one helper tests and decision preservation. | Complete score/PAN/credit-note/tax delta engine and designed82/9/4/3/2 fixtures. |
| Bank | Literal contains/direction helper/API tests; existing/future apply wiring. | Real scenario E2E, client/history/payment/exception spec and associate client-scoped creation. |
| Worksheet | Two-row draft with links; accepted exact rows retained. | Full Table3.1/4 by tax head, versions/locking and independent hand-check. |
| Kannada query | Actual simulated query→private upload+answer→exception note passed. | Published browser flow and complete expiry/abuse/notification coverage. |
| Maker-checker | Mock self-review/partner/ARN and locked write regression tests. | Actual multi-user complete close flow; transactional concurrency and before/after audit. |
| Isolation | Real cross-firm/client404 and portal403; assigned8 vs firm32; portals1 each. | Exhaustive endpoint/method/role matrix and deployment proof. |
| Design | Scoped lint pass and live style-guide screenshot. | All components/states, rendered conformance and visual regression. |
| Motion/3D | Working local poster, shared motion tokens, current30fps capture. | Required live optimized scene/pinned story/full matching/stamp and60fps/reduced-motion traces. |
| Performance | Successful bundle build only. | Exact initial-request budgets, benchmarks,Lighthouse,CWV. |
| Clean audit |41-test run and several fixed integration defects. | Open High/Medium findings plus full axe/ESLint/format audit. |
| Prohibited integrations | Product source scan found none of Supabase/Firebase/PlanetScale/Stripe/Razorpay. No tax filing adapter. | Whole dependency/transitive/starter cleanup and final deployed-code audit. |

Exact engineering next steps and reasons are in `AUDIT_REPORT.md`; delivery links are in `HANDOFF.md`. No partial pass is silently substituted for the user's complete production requirement.

## Later app-wide sample-data update

`DUMMY_DATA_README.md` contains every supplied dummy credential and a module guide. The additive `db:seed-all` command expands only existing unlocked demo periods and retains earlier records and decisions. Source-linked sales summaries, private CSV downloads and labelled simulated admin examples are narrow additions, not full production acceptance. No original Section 17 checkbox is cleared by adding dummy records. Full worksheet/export correctness, financial scenarios, background execution, audits and deployed-browser verification remain open.
