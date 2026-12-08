# Additional dummy data

Added on3 December2026 in response to the request for more than five dummy records.

## What was added

Each of46 unlocked November2026 client periods across the Sahyadri and Kaveri demo firms received **12 visible reconciliation invoices and12 bank transactions**. Six underlying counterpart rows support the invoice pairs, so the database gained1,380 rows in total.

The12 visible invoice cases comprise4 exact matches,2 amount differences,2 books-only,2 GSTR-2B-only and2 possible duplicates. Bank examples include customer receipts, staff meals, electricity, rent, payroll, broadband, charges, fuel and3 transactions needing categorisation. Names, narrations and values are sample data only.

## Where to see it

Open the existing Lekka Close app, refresh, choose **November2026**, and open a client period's **Purchases vs2B** or **Bank** tab. API checks verified12 new invoices and12 new bank rows for Annapoorna Provision Stores in Sahyadri and BlueOak Digital Solutions in Kaveri.

The database is shared by the already-published app, so this data-only change requires no republish. Owner-private Manus access remains unchanged.

## Safeguards and evidence

The optional command `pnpm db:seed-extra` only inserts deterministic, demo-marked rows in the two known demo firms. It does not delete or update existing rows, reset decisions, change statuses or send messages. Ready-to-file/filed periods are excluded and the lock is checked again during insertion. A second actual run added **zero** rows.

The pure generator's focused tests check stable scoped UUIDs, integer paise, valid GSTINs, dates, counts, status mix and bank directions. `evidence/extra-demo-first-run.log`, `extra-demo-rerun.log`, `extra-demo-api.json`, `extra-demo-tests.log` and `extra-demo-lock-check.log` contain the scoped evidence. A future intentional demo reset removes these additions; the command can restore them afterward.

These additions improve demonstration depth; they do not complete the original full-volume fixture, financial-engine, worksheet or production-audit requirements.
