# Lekka Close

**MDN-DEMO-SW-01** · demo project by [MyDesignNexus](https://github.com/aiwithrakshi-dev)

| | |
|---|---|
| Demo number | MDN-DEMO-SW-01 |
| Live demo | https://lekkaclose-elvpyqyu.manus.space/ |
| Prompt | https://drive.google.com/file/d/1jwXd4jUhapOd1XCF9ckBv6ISVUW4dn--/view |
| Source archive | https://drive.google.com/file/d/1aQmpaRsxTVKbahzSui8E3JLLsF3PG0Nm/view |
| Platform | manus.im |
| Developer | Rakshith |
| Licence | [MIT](LICENSE) |

---

# Lekka Close

Lekka Close is a draft-only GST reconciliation and month-end close workspace for Indian CA firms. It brings purchase registers, GSTR-2B, bank statements, exceptions, client questions and source-linked draft views into a firm-scoped workflow. It does **not** file returns, connect to GST portals/GSPs or banks, or send real client messages.

**Release status: controlled sample-data demonstration, not production accepted.** The full brief remains the target. Sparse fixtures, incomplete matching/worksheet logic, missing background jobs and unfinished accessibility/performance audits are material limitations. Read [the audit](docs/AUDIT_REPORT.md), [test evidence](docs/TEST_REPORT.md) and [acceptance status](docs/ACCEPTANCE.md) before evaluating this version. Do not upload real financial or personal data.

## Development and database preparation

Requirements: Node.js 20+ and pnpm 10.18.0 (pinned in `packageManager`). React/Vite and Express share one origin. The Manus-managed MySQL-compatible database and private file service are provisioned automatically; no user-created database, connection string or external API key is required.

```sh
pnpm install --frozen-lockfile
pnpm db:migrate   # application-owned additive SQL, including guarded legacy-column upgrade
pnpm db:seed      # additive migrations plus versioned demo initialization, then exit
pnpm db:seed-extra # optional: 12 visible invoices + 12 bank transactions per unlocked demo client
pnpm db:seed-all  # optional: app-wide examples, real private CSVs and complete demo-module coverage
pnpm dev         # Express + Vite, default port 3000
pnpm check       # strict TypeScript
pnpm test        # Vitest pure helpers and mocked-DB API/security tests
pnpm lint:design # scoped first-party static design-token rules
pnpm build       # Vite client + Express server bundles
pnpm start       # production entrypoint after build
```

Startup also runs additive migrations and the versioned demo seed before `/health/ready` becomes successful. `drizzle/0001_lekka_close.sql` creates application tables; `0002_private_document_bytes.sql` upgrades older document tables only when schema metadata shows the nullable column is absent. These scripts do not delete business rows. `pnpm db:push` is the retained schema-development generation command, not the application startup migration path; do not invoke it casually.

**Development and production share the managed database.** Tests must use authorized, scoped demo records. Never run a destructive SQL reset against other tenants. The demo reset product endpoint is partner-only and demo-firm-only.

The optional `db:seed-extra` command adds deterministic sample invoices and bank transactions to each unlocked latest-month client in the two existing demo firms. It never resets or overwrites existing rows or decisions, skips ready/filed periods, and inserts nothing twice on rerun. Changes appear in the already-published app because its database is shared; no republish is needed for this data-only update. A later deliberate demo reset removes the additions; run the command again to restore them. This improves demonstration depth but does not satisfy the original full-volume financial fixture acceptance requirement.

## Runtime configuration

`NODE_ENV` and `PORT` select serving mode/port (3000 by default); `DATABASE_URL` and managed service credentials are injected at runtime and must not be committed or bundled for the browser. `APP_URL` is used when composing simulated query links; relative links work when it is absent. No LLM integration is needed or used for matches, totals or statuses. The complete requested `SESSION_SECRET`/`DEMO_MODE`/`AI_PROVIDER`/`DEFAULT_TIMEZONE` environment validation and time-zone job configuration are **not yet implemented**. Do not infer production hardening from their names in the original brief.

The Dockerfile pins Node 22 and pnpm 10.18.0, installs from the lockfile, builds, and starts `dist/index.js`. Managed deployment probes `/health/ready`. Container filesystems are ephemeral; documents use managed private object storage with a managed-database byte fallback, not local disk persistence.

## Demo accounts

All seven accounts use **`Demo@12345`**. They are public demonstration credentials, not production identities.

The complete per-account username/password/role table, including the existing technical QA dummy login, access instructions and app-wide sample-data guide is in [DUMMY_DATA_README.md](DUMMY_DATA_README.md). `db:seed-all` is additive, skips locked periods, and does not execute jobs or real communications. The shared records are separate from publishing the new Sales/download/admin display code.

| Email | Role / workspace |
|---|---|
| `admin@lekka.demo` | Platform administration |
| `partner@sahyadri.demo` | Partner, Sahyadri and Co. (32 clients) |
| `manager@sahyadri.demo` | Manager, Sahyadri and Co. |
| `associate@sahyadri.demo` | Associate, assigned clients only |
| `partner@kaveriledger.demo` | Partner, Kaveri Ledger Associates (18 clients) |
| `owner@annapoorna.demo` | Annapoorna client portal |
| `owner@hoysalasilks.demo` | Hoysala Silks client portal |

## Architecture and controls

`client/` contains React 19/TypeScript/Vite, Router, TanStack Query/Table/Virtual, token-restyled Radix primitives, RHF/Zod, Recharts, Lucide and GSAP. Lenis is landing-only. The R3F/drei scene source is retained, but its runtime import was removed after measuring approximately 252–254 KB gzip, above the 220 KB scene budget. A generated local ledger poster is displayed instead; the required pinned 3D story is unfinished.

`server/` exposes Express REST at `/api/v1`, custom email/password authentication, firm/client scoping, imports and deterministic services. The starter's tRPC/OAuth code is not the Lekka demo sign-in path. `shared/` contains domain/UI contracts; `drizzle/` holds MySQL schema declarations and SQL; `docs/` records design, evidence and remaining work.

Passwords use bcrypt cost 12. Random session/token hashes are persisted. The final acceptance wording governs six failed sign-ins and a 15-minute lock. Mutations require `X-Requested-With: LekkaClose`. HTTPS embedded Preview needs `SameSite=None; Secure`; plain local HTTP uses Lax separately. Staff period mutation guards protect ready/filed reconciliation/checklist/bank/import writes; manager/partner-only exception resolution and firm-wide rule management avoid associate-wide changes. Transactional locking, complete concurrency proof, sliding session renewal and complete auditing remain open.

## Actual reconciliation and bank behavior

`server/src/recon.ts` is pure deterministic code. It normalizes invoice identifiers, builds exact supplier-GSTIN candidates (name fallback only when GSTIN is absent), enforces the configured date window and the larger absolute/relative amount tolerance, assigns pairs one-to-one, marks duplicates, records reciprocal pair IDs, and preserves decided rows on reruns. Counterpart source rows use `paired_source` so they are not displayed twice. Nine helper tests cover the implemented behavior.

This is **not** the complete requested scorer: Jaro–Winkler weighted scoring, PAN fallback/GSTIN mismatch detection, separate credit-note matching, all per-tax-field deltas and complete exception generation remain unfinished. Imported source display amounts and worksheet provenance need a complete financial hand-check. Seed labels do not establish the required 82/9/4/3/2 status mix.

Bank rules use enabled, case-insensitive literal narration/counterparty contains matching plus direction, preserve manual/decided rows, and apply to future imports and unlocked existing rows. Counterparty history, full UPI/NEFT parsing, purchase-payment linkage and requested exception grouping remain unfinished. Firm-wide rule writes are limited to managers/partners; client-scoped associate rule creation is the next step rather than permitting cross-client changes.

## Imports, queries and future adapters

The current CSV/XLSX importer handles a limited alias-based layout and reports row errors; simple array JSON is accepted. Samples are tiny CSV downloads, not the required real three-client fixture catalog. Text PDFs are extracted and return a clear unsupported-layout response; no bank PDF mapping is claimed. Portal-nested GSTR-2B JSON, saved mapping, worker isolation/timeouts, transactional batches, full deduplication and SSE progress remain open.

Queries are simulated in the outbox, with hashed, expiring target-scoped links. The public form supports Kannada text responses and allowlisted private uploads of up to 20 MB; evidence appends to the linked exception for staff review, never automatic financial resolution. Invitation acceptance and reset token paths are implemented. Real WhatsApp/email/SMS providers would replace the simulated delivery boundary with a separately authorized server adapter and managed secrets; none is active.

The current worksheet adds five source-linked sales groups in section 3.1 to the existing minimal two-row ITC illustration; it is not a complete GSTR-3B computation, and the legacy worksheet export is not a complete section-by-section counterpart. All draft views/exports must carry: **Draft for professional review. Verify against current GST notifications. Not a filed return.**

## Evidence and handoff

[HANDOFF.md](docs/HANDOFF.md) indexes the six real screenshots, two actual silent screen recordings, checks and exact next steps. The recordings show current functionality at 30fps; they do not prove a missing pinned story, full matching signature or 60fps target. No Lighthouse, full axe/visual-regression audit or clean end-to-end production certification is claimed.

## Project design and development credit

Designed and developed by [mydesignnexus](https://www.mydesignnexus.in/).

Requested watermark: **mydesignnexus**. This is project-level attribution; existing third-party author and licence notices remain unchanged. See [source attribution](docs/SOURCE_ATTRIBUTION.md) for supported first-party code coverage and the idempotent header check.
