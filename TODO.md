# Required product outcomes

- [x] Add the requested “mydesignnexus” watermark and linked “Designed and developed by https://www.mydesignnexus.in/” attribution throughout the app and supported first-party source code, preserving existing licences, generated files, applied migrations, app identity, access controls and financial data. Add the watermark to the product recording without changing its narration, chapters or privacy redaction; verify affected checks and save a checkpoint. Publish only with current approval for this branding update. Evidence: 168 eligible source files credited, global accessible attribution, 56 real responsive/theme/route-family cases, 24 actual branded-player checks, 77 automated tests and unchanged audio/caption/chapter evidence. See docs/SOURCE_ATTRIBUTION.md and docs/product-video/branded-manifest.json. The user explicitly approved this separate publication; checkpoint and deployment success are established by their managed receipts, not by this checklist.
- [x] Create a complete product walkthrough using actual screen recordings of the existing demo app, not generated imitation UI, and add an accessible, responsive video section immediately after the landing hero. Include playback controls, a real captured poster, captions/transcript and truthful demo-only messaging; preserve existing client records, decisions and locked periods. Verify the video file and landing placement, then save a checkpoint; publish only with current authorization. Evidence: 141.72-second genuine film, eleven chapters, full decode, privacy-redacted closing view, 24 real browser/media checks and 72 automated tests; see docs/PRODUCT_VIDEO.md and docs/evidence/product-video-*. Current publication approval is recorded; deployment success is established separately by the managed publication receipt.
- [x] Populate all implemented data-backed app modules with safe dummy records (clients/periods, invoices, bank, sales, documents/import history, review exceptions, multilingual queries, rules, activity, outbox and labelled simulated admin job examples) and provide a downloadable README containing every supplied dummy login, password, role and usage instructions. Preserve existing decisions and locked periods; verify counts, rerun safety and account sign-ins. Evidence: 14,522 new records across 96 unlocked periods; 254 locked periods unchanged; isolated rerun added zero; 64 automated tests and 64 real local API checks pass; all eight documented dummy logins work. See DUMMY_DATA_README.md and docs/evidence/app-demo-*.
- [x] Add more than five realistic dummy records: at least 12 visible reconciliation invoices and 12 bank transactions per unlocked latest-month demo client, without deleting data, overwriting decisions, changing locked periods, or duplicating additions on reruns. Verified for 46 November 2026 client periods; see docs/EXTRA_DEMO_DATA.md.


1. **Demo sign-in:** "Try a demo account" chips fill the form; partners land on the firm dashboard, client users on `/portal`.
2. **Sign-up and onboarding:** firm details, team invites, compliance defaults, first client (GSTIN validated by format and checksum), and a sample data import, ending on that client's period workspace.
3. **Import a month:** drop a bank statement (CSV, XLSX or text PDF), a purchase register (Tally or Zoho export) and a GSTR-2B file (portal JSON or XLSX); each is detected, mapped (saved per client), validated with row-level errors and imported with real progress.
4. **Reconcile:** purchases are matched to GSTR-2B automatically (Section 9.2). The screen shows totals by status, and the matched pairs animate into place (Section 6.6). The associate reviews suggested matches, accepts or rejects them in bulk, and resolves the rest.
5. **Bank:** transactions are categorised by rules; unexplained ones become exceptions; the associate creates a rule from any transaction ("Always map narrations containing SWIGGY to Staff welfare").
6. **Ask the client:** from any exception, "Ask client" drafts a polite query in the client's language with exactly what is needed; it is sent through the simulated WhatsApp or email channel with a `/q/:token` link; the client answers or uploads there, and the exception updates.
7. **Draft GSTR-3B:** the ITC and 3B tab builds the worksheet from reconciled data, with every figure traceable to its source lines.
8. **Review and approve:** the associate marks the period "Prepared"; a manager reviews exceptions and signs off "Reviewed"; the partner approves "Ready to file"; after filing on the portal outside the app, the partner records "Filed" with the ARN and date.
9. **Calendar:** due dates for every client are visible, with overdue and at-risk highlights.
10. **Invite, password reset and reset demo data** work end to end in demo mode (Section 10, item 4).

---





Verify on the deployed app, tick in `docs/ACCEPTANCE.md`, and fix any failure before reporting completion.

- [ ] All seven demo accounts sign in to the right place; wrong passwords fail clearly; a sixth wrong attempt locks the account for 15 minutes.
- [ ] A new firm sign-up completes onboarding and imports the sample files into its first client.
- [ ] Every route loads without console errors in light and dark at 360 px and 1440 px.
- [ ] The sample files import with correct counts; a file with bad rows reports each one clearly.
- [ ] Reconciliation of the fixture months produces exactly the designed status mix; user decisions survive re-runs.
- [ ] Bank rules categorise as expected; "Create rule" applies to matching transactions.
- [ ] Every worksheet figure traces to its source rows and totals match a hand check for one client.
- [ ] A query sent in Kannada is answered with an upload at `/q/:token`, and the exception updates.
- [ ] Maker-checker holds: the preparer cannot review; only a partner approves; "Filed" requires an ARN.
- [ ] Cross-firm, cross-client and portal isolation hold (tests prove it).
- [ ] `lint:design` passes; the style guide shows every token and component; visual regression passes.
- [ ] Motion respects reduced motion; the matching moment and stamp run at 60 fps; 3D appears only in the three allowed places, lazy-loaded, with the poster fallback working without WebGL.
- [ ] Performance budgets and Lighthouse targets are met.
- [ ] All tests pass; `docs/AUDIT_REPORT.md` has no open Critical, High or Medium findings; axe shows zero serious or critical violations.
- [ ] The repository contains no Supabase, payment, filing or third-party database code or dependency.

---


See docs/ACCEPTANCE.md for evidence-based status.

- [x] Retain mydesignnexus source/app attribution, add Contact us on WhatsApp +91 8861 241984, watermark all three current delivered recordings, and provide a clearly explained feature tour whose actual narration, captions, actions and screens align. Preserve private identities and financial state; verify affected checks and save a checkpoint. Publish this further update only with current approval. Evidence: 171 credited source files, 56 two-link attribution cases, 401.567s genuine thirty-chapter narrated tour/126 captions, both earlier shorts branded/narrated, zero capture business writes/page errors, actual final audio/visual review with no timestamped mismatch, 25 final managed-player checks, 77 tests/12 files plus TypeScript/design lint/build. User explicitly approved publishing; final save/live status is established only by managed receipts. Original production acceptance remains open.
