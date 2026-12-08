# Lekka Close — handoff

## Release status

A functioning Manus-managed React/Express/MySQL **controlled sample-data demonstration**, not the production-ready release requested in the master brief. Publication is a separate managed operation after the canonical checkpoint; only a confirmed successful publish receipt/final reply establishes the permanent live URL. The first publication defaults private; use the result card's **Change visibility** if public access is desired. Do not upload real client information or rely on the draft for tax eligibility.

Implemented foundations include a branded landing/auth experience, dashboard/client/period workspaces, reconciliation and bank decisions, queries/portal, calendar/reports/settings/admin/style guide, custom bcrypt12/session authentication and managed MySQL migrations. Two firms contain32/18 clients. Real local HTTP checks verify all7 demo credentials and scoped firm/portal reads, recovered/fresh imports and duplicate/row errors, Kannada query+private upload, invitation acceptance and reset single-use replay rejection. TypeScript,41 tests in6 files, scoped design lint and production build pass. These are not full deployed acceptance.

## Demo accounts

All accounts use **`Demo@12345`**.

| Email | Role |
|---|---|
| `admin@lekka.demo` | Platform admin |
| `partner@sahyadri.demo` | Sahyadri partner |
| `manager@sahyadri.demo` | Sahyadri manager |
| `associate@sahyadri.demo` | Sahyadri assigned-client associate |
| `partner@kaveriledger.demo` | Kaveri partner |
| `owner@annapoorna.demo` | Annapoorna portal |
| `owner@hoysalasilks.demo` | Hoysala Silks portal |

## Requested screenshots

| View | Actual file | Evidence limit |
|---|---|---|
| Landing hero | [landing-hero.png](screenshots/landing-hero.png) |1440×1000, real page/local poster. |
| Dashboard | [dashboard.webp](screenshots/dashboard.webp) |893×768,32-client firm. |
| Purchases vs2B | [reconciliation-review.webp](screenshots/reconciliation-review.webp) |893×768, sparse current review table; no selected row/full matching signature shown. |
| Worksheet | [worksheet.webp](screenshots/worksheet.webp) |893×768, minimal two-row draft, not full GSTR-3B. |
| Kannada public query | [kannada-query.png](screenshots/kannada-query.png) |1440×1000, text/file form. |
| Design system | [design-system.webp](screenshots/design-system.webp) |893×768, token/type guide. |

## Actual screen recordings

[Landing scroll walkthrough](recordings/landing-scroll-walkthrough.mp4):12.37s, silent H.264,1440×900,30fps. It shows the implemented static four-step page, **not** the missing pinned3D story.

[Matching decision](recordings/matching-decision.mp4):10.23s, same format. It shows a real seeded-row acceptance/current line effect, **not** the full specified signature or proof of60fps. Representative frames and file metadata were inspected.

## Documentation and evidence

[README](../README.md) covers setup, runtime, scripts, architecture, actual algorithms/limits and simulated adapter boundaries. [DESIGN](../DESIGN.md), [implementation/design plan](../plan.md), [phase ledger](PLAN.md), [acceptance](ACCEPTANCE.md), [test report](TEST_REPORT.md), [audit](AUDIT_REPORT.md), [design conformance](DESIGN_CONFORMANCE.md), [decisions](DECISIONS.md), [asset provenance](ASSETS.md) and [skills used](SKILLS_USED.md) are included.

Machine-readable [account/isolation evidence](evidence/api-smoke.json), [workflow evidence](evidence/workflow-smoke.json), [fresh import evidence](evidence/fresh-import.json) and final compiler/test/lint/build logs are in `evidence/`. The original failed import is retained as `workflow-smoke-before-fix.*`; it is not hidden behind the later pass.

## Material unfinished work: why and exact next step

| Area | Why not accepted | Exact next step |
|---|---|---|
| Fixtures/imports | Sparse seed/tinyCSV samples and limited layouts do not exercise the requested real financial workload. PDF layouts, nested2BJSON, mapping,SSE,atomic batches/complete dedupe are absent. | Build three-client real fixture catalog/requested row volumes, dedicated parsers/workers and transaction/fingerprint pipeline, then assert row counts/errors. |
| Matching/bank | Exact normalized/tolerance helpers are only part of the specified deterministic engine. | Weighted/Jaro–Winkler/PAN/credit-note/tax deltas/exception engine; complete bank history/payment links; assert exact designed status mix and rerun decisions. |
| Worksheet | Current two-row total-tax illustration is not a full tax-head/source-traced/versioned3B worksheet. | Implement Table3.1/4 and per-head provenance, versions/locked snapshots, align export, independently hand-check one full month. |
| Security/reliability/jobs | Multi-step writes/token claims not fully atomic; sessions/audits/env/worker limits incomplete; jobs/full calendar absent. | Transactions/atomic claims/race tests, centralized scope/lock/audit/session lifecycle; durable idempotent jobs and configurable QRMP/extension rules. |
|3D/motion | Scene exceeded220KBgzip and was removed from runtime. Static story/current decision is reduced scope. | Optimize/lazy-load scene, implement pinned/reduced-motion variants and full matching moment; profile/record actual60fps. |
| Audit/release | Full route/theme/stress/keyboard/screen reader/axe/visual regression,Lighthouse/CWV/benchmark and fresh-browser deployed close flow not executed. | Complete Sections13–17 and fix every open High/Medium finding before production use or acceptance. |

No payments, real messaging, GST filing, external database account or required API key was added to the product. Every draft must say: **Draft for professional review. Verify against current GST notifications. Not a filed return.**
