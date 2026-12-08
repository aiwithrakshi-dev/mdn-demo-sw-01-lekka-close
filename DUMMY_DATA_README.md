# Lekka Close — dummy data and complete demo login credentials

Updated: 3 December 2026. These are fictional demonstration accounts only. Do not use these passwords for a real account or upload real financial or personal information.

## Open the app

Existing deployed app: https://lekkaclose-elvpyqyu.manus.space

The site is currently **owner-private**. First sign in to Manus with the account that owns this project, open the app, then use one of the app logins below. A Manus access screen is separate from the Lekka Close email/password form. App dummy credentials do not bypass Manus site visibility. Public access can be changed using the publication result card; this update does not change visibility or private API protection.

Data is stored in the shared managed database, so added records are available to the existing deployed app. You have authorized publication of the new Sales-summary, file-download and simulated-job display updates after verification. Publication is a separate operation from loading records; the final handoff and publication receipt confirm whether that deployment completed. This README is not itself a claim of a successful deployment or fresh-browser certification.

## Standard demo accounts — all seven

The **username is the full email address**. Passwords are case-sensitive. The password is repeated explicitly for every account below.

| Username / email | Password | Name | Role | Workspace / access |
|---|---|---|---|---|
| `admin@lekka.demo` | `Demo@12345` | Lekka Platform Admin | Platform admin | `/admin`: organisations, users, simulated outbox and labelled demo job examples; not a firm workspace |
| `partner@sahyadri.demo` | `Demo@12345` | Vikram Rao | Partner | Sahyadri and Co., Chartered Accountants; 32 clients; best starting account |
| `manager@sahyadri.demo` | `Demo@12345` | Meera Hegde | Manager | Sahyadri firm; review permissions, but not partner-only approval or filing records |
| `associate@sahyadri.demo` | `Demo@12345` | Arjun Shetty | Associate | Only the eight assigned Sahyadri clients; cannot perform manager/partner review or firm-wide rule changes |
| `partner@kaveriledger.demo` | `Demo@12345` | Kavya Narayan | Partner | Kaveri Ledger Associates; 18 clients; separate demo tenant |
| `owner@annapoorna.demo` | `Demo@12345` | Annapoorna Owner | Client portal | Only Annapoorna Provision Stores; `/portal`, requests and documents |
| `owner@hoysalasilks.demo` | `Demo@12345` | Hoysala Owner | Client portal | Only Hoysala Silks and Sarees; `/portal`, requests and documents |

All seven stored bcrypt hashes were checked against the passwords above, and fresh local HTTP sign-in succeeded for all seven plus the QA account below. The full API verification passed 64/64 checks, including sample downloads, tax-head totals and access boundaries (`docs/evidence/app-demo-api.json`). Use the Partner account first, then sign out to try another role. Six incorrect attempts can temporarily lock an account for 15 minutes; this data update does not reset passwords or clear lockouts.

## Existing technical QA dummy account

This eighth `.demo` login already existed from the invitation/password-reset workflow test. It is included so the dummy-account list is complete, but it is **not** a standard role-demo shortcut and may have no assigned clients.

| Username / email | Current password | Name | Role / workspace |
|---|---|---|---|
| `qa-invite-1796298787@lekka.demo` | `DemoReset12345` | Demo QA Invitee | Associate, Sahyadri and Co. |

Its current password was separately verified against its stored hash. The earlier invitation-test password `DemoInvite12345` has been superseded and should not be used. Future test executions or account changes can create additional test users; this table describes the accounts verified for this handoff, not credentials for future accounts.

Client contact addresses such as `accounts002@client.demo` are **not login usernames**. There is no shared password for arbitrary client contact emails. Accounts belonging to newly created non-demo workspaces are not part of this list, and their passwords are not supplied or changed.

## Where to find the dummy data

Start with **November 2026** in the app's month selector. Open **Clients → Annapoorna Provision Stores → November 2026** using the Sahyadri Partner account. The second firm's equivalent walkthrough is **BlueOak Digital Solutions → November 2026**. December 2026 is also populated for unlocked periods.

| Screen / module | Sample data available |
|---|---|
| Dashboard, clients, calendar and reports | Existing two demo firms, 50 clients, seven months of period/status history; summaries derive from the stored records |
| Purchases vs 2B | 32 additional visible sample invoices per populated period: 24 exact matches, two differences, two books-only, two GSTR-2B-only and two duplicate examples; source pairs are computed by the deterministic matching code |
| Bank | 60 sample transactions per populated period, with debits and credits; normally 51 categorized and nine unexplained when the supplied demo rules remain enabled |
| Sales | 30 sample sales source records per populated period, with taxable, zero-rated, nil/exempt and non-GST examples and explicit IGST/CGST/SGST/cess fields |
| Draft worksheet | Source-linked section 3.1 sales summaries plus the existing minimal ITC illustration; not a complete GSTR-3B calculation |
| Documents / imports history | Four real UTF-8 CSV files per populated period: 60 bank rows, 30 purchase rows, 28 GSTR-2B rows and 30 sales rows; downloadable bytes are stored privately in the managed database |
| Review / exceptions | Eight labelled sample scenarios per populated period, including missing invoices, amount differences, duplicates, unexplained bank payments and blocked-credit review; illustrative open, waiting, query-sent, resolved and accepted-risk states |
| Queries and client portals | Two labelled sample conversations per populated period; English, Kannada and Hindi examples; pending, answered and closed states; response links for active seeded conversations |
| Rules | 40 firm-wide demo narration rules per firm after adding 28 new patterns to the existing 12; no invented hit counts |
| Activity | Explicit sample-data-load entries tied to each populated client's period; not claims that staff completed financial work |
| Admin outbox | Simulated messages with actual sample text and response links; no real email, WhatsApp or SMS is sent |
| Admin job examples | Six persisted illustrative examples, all labelled **simulated — not executed**; no scheduler or real automation execution is claimed |
| Team and settings | Existing role memberships, firm details, compliance defaults and checklists remain available and unchanged |

Counts above describe this fixture set, not the entire database. Older records and earlier test uploads are preserved, so some tables display more records. Locked Ready-to-file and Filed periods are deliberately not modified or backfilled. Historical filed months can therefore remain sparse. Current-month checklist and workflow statuses are not advanced just because sample rows were added.

### Actual data-load result

The completed load added **14,522 database records** across **96 unlocked client periods** in November and December 2026: 12,828 invoice/bank/sales source rows, 384 private CSV documents, 768 review examples, 192 queries, 56 new rules, 102 sample activity/job-example records and 192 simulated outbox records. The earlier invoice/bank fixtures were reused, not duplicated. **254 locked periods were unchanged**, and zero expanded fixture rows were found in locked periods. Exact counts are in `docs/evidence/app-demo-summary.json`.

An isolated second verification run added **zero records across every seeded table** (`docs/evidence/app-demo-rerun-isolated.log`). Existing records, passwords, decisions and period statuses were preserved.

## Safe demonstration notes

- Every new review/history scenario is labelled as a demo. Seeded `resolved` or `accepted_risk` examples are illustrative states, not a real professional decision.
- Sample documents are marked **uploaded** and carry seed-origin metadata. They are actual files, but their presence is not evidence that the live import pipeline executed.
- Active query tokens are random, hashed in the query table and expire after 30 days. The raw link is kept in the simulated delivery record, like the app's delivery adapter. Closed requests are not answerable. Never put real client information into these shared demo links.
- Sales values are deterministic fixture values; no LLM generates financial numbers, matches or statuses. The full original matching/worksheet, accessibility, performance, background-job and production-acceptance gaps remain documented in `docs/AUDIT_REPORT.md` and `docs/ACCEPTANCE.md`.
- Every draft requires professional review. **Draft for professional review. Verify against current GST notifications. Not a filed return.**

## Restore or add the fixture set again

From the managed project directory, run:

```sh
pnpm db:seed-all
```

The command targets only the two known demo organisations and their existing unlocked last/current-month periods. Stable primary keys and guarded `INSERT IGNORE` statements make it additive and rerunnable. It does not delete records, overwrite existing decisions, change passwords, advance statuses, clear lockouts, send communications or execute jobs. Existing rule patterns are preserved. If someone changes or disables rules, newly generated examples follow the actual enabled rule set rather than fabricating a categorization success.

The older `pnpm db:seed-extra` command restores only the earlier 12-invoice/12-bank subset. `db:seed-all` includes that subset without duplicating it. A deliberate Settings → Data demo reset removes the sample additions; rerun `db:seed-all` afterward to restore them in eligible periods. Do not reset a workspace merely to inspect the samples.

## Verification and release status

The app remains a **controlled sample-data demonstration, not production accepted**. Evidence for this update is stored under `docs/evidence/app-demo-*`: insertion counts, zero-addition rerun check, API access checks, sales hand-check, tests and build. The credentials check is `docs/evidence/all-dummy-password-check.log`. These checks do not certify a fresh deployed-browser session, a real tax filing or successful scheduled automation.
