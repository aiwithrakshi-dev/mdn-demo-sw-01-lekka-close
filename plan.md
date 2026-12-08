# Lekka Close — implementation plan

Product kind: software / professional fintech workspace.

## Approach and structure

Build one React 19 + TypeScript + Vite application served by Express, using the Manus-provisioned MySQL database through Drizzle. All new product APIs use `/api/v1`. Custom email/password demo authentication replaces OAuth for the product. Every business operation is scoped by organisation and role. Amounts use integer paise. No payments, live communications, bank integration or filing is implemented.

`client/src/app` owns the shell and data access; `client/src/components/ui` owns reusable primitives; `client/src/features` owns screens; `client/src/motion` owns scoped GSAP primitives; `client/src/styles/tokens.css` owns the supplied palette and scales; `shared/lekka.ts` owns public API types; `server/src` owns deterministic services and REST handlers; `drizzle` owns the managed MySQL schema and migrations; `docs` records requirements, evidence and incomplete items.

## Visual direction

Use the user's “Ruled ledger, modern instrument” direction without reinterpretation: warm paper, white panels, thin ledger rules, fountain-pen blue actions, a red cloth-book brand mark, brass only for meaningful review states. IBM Plex Sans for interface and Plex Mono for financial identifiers, tabular Indian-grouped figures, compact consistent hierarchy. App shell is a 232px side ledger index and a calm horizontal top bar. Dashboard focal point is monthly close progress, followed by client priorities. Working surfaces do not contain 3D or decorative imagery.

Brand essence: A precise monthly-close instrument for Karnataka CA practices. Calm, exact, accountable. Voice examples: “Your month, under control.” and “Review 8 exceptions.” Logo is a red ledger with a white spine rule and brass clasp, paired with the name held in APP_NAME. Every action states its actual effect; simulations are labelled.

Motion is short, scoped GSAP transform/opacity only; all animations become instant for reduced motion. The custom ledger render is confined to public/auth surfaces and is the fallback for a lazy procedural 3D scene. Main app data stays still while being read.

## Build phases

1. Read brief and design references; create plan, tokens, motion primitives and shared contracts.
2. Implement deterministic seeded managed-DB backend, custom demo auth, org/role scoping, clients, recon, queries and workflows.
3. Build the main dashboard, clients and client period workspace, review, queries, calendar, imports, rules, reports, activity and settings.
4. Build public landing, auth, portal and design-system surfaces. Connect every presented action to a real state transition, download or navigation.
5. Run TypeScript, build, deterministic/unit/API checks and requested visual/browser inspection. Record actual evidence, not assumed passes.
6. Preserve remaining enterprise acceptance requirements as open if not verified. Save a checkpoint and deliver Preview; publication is a separate user-controlled operation.

The attached master prompt is the full desired scope. This pass prioritises a coherent operational demo over claiming unverified production readiness. `docs/ACCEPTANCE.md` is the truth source for completed versus outstanding requirements.
