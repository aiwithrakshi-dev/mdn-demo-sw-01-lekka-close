# Design system — Lekka Close



This section is the source of truth for every pixel and every motion. Write it into `DESIGN.md` at the repo root before any feature code, implement it as tokens (Section 6.9), and build every screen only from these tokens and components. If a skill suggests a change, log the reason in `docs/DECISIONS.md` and update `DESIGN.md` first; never diverge silently.

### 6.1 Theme: "Ruled ledger, modern instrument"

The product feels like a precise instrument laid on a clean accounting ledger. Visual cues come from the subject: fine ruled lines of ledger paper (hairline row rules in tables), the red cloth of a traditional bahi-khata ledger (brand mark only), a brass clasp (highlights and success moments) and fountain-pen ink blue (actions). Calm, exact and trustworthy; numbers are the hero. No gradients on surfaces, no glass, no neon, no purple, no emoji, no stock illustrations.

### 6.2 Colour tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#F6F5F1` | `#0D0F12` | App background |
| `--surface` | `#FFFFFF` | `#15181D` | Cards, panels, tables |
| `--surface-2` | `#EEECE6` | `#1C2027` | Hover, table header, inputs at rest |
| `--rule` | `#DEDAD0` | `#2A2F37` | Hairlines, ledger row rules |
| `--rule-strong` | `#C9C3B4` | `#3A404A` | Section rules, focus-adjacent borders |
| `--ink` | `#15171C` | `#ECEEF2` | Primary text, figures |
| `--ink-2` | `#5B606A` | `#A3AAB5` | Secondary text, labels |
| `--primary` | `#1F3C88` | `#8DA8F0` | Actions, links, focus ring, selected nav |
| `--on-primary` | `#FFFFFF` | `#0B1530` | Text on primary |
| `--brand` | `#A4231B` | `#E2685E` | Logo, landing hero, brand moments only |
| `--brass` | `#A8741A` | `#E0B45A` | Needs review, highlights, success stamp |
| `--matched` | `#17734A` | `#5CC98F` | Matched, cleared, on track |
| `--mismatch` | `#B42318` | `#F07A6E` | Errors, missing, overdue, destructive |

Rules: `--brand` never marks a status (keeps red meaning "brand" in the logo and "problem" only through `--mismatch`). One `--brass` highlight per view at most. Every text pair meets WCAG 2.2 AA (4.5:1 body, 3:1 large text and UI boundaries); record measured ratios in `DESIGN.md`. Charts use a fixed series order: `--primary`, `--brass`, `--matched`, `--ink-2`, then 30% tints; never rely on colour alone (add labels or patterns).

**Reconciliation statuses** (pill: tinted background at 12% plus solid text and an icon): Exact match (`--matched`, check), Matched with differences (`--brass`, scale icon), In books not in 2B (`--mismatch` outline, alert), In 2B not in books (`--mismatch` solid, file-question), Possible duplicate (`--brass` outline, copy), Ignored (`--ink-2`, minus).

**Period statuses:** Not started, Data received, Reconciling, Prepared, Reviewed, Ready to file, Filed, each with a fixed token and icon, shown as a progress rail in the period header.

### 6.3 Typography

One superfamily for perfect matching: **IBM Plex Sans** (400, 500, 600, 700) for all UI and headings; **IBM Plex Mono** (400, 500) for GSTINs, invoice numbers, ARNs, file names and the difference column in reconciliation; **Noto Sans Kannada** and **IBM Plex Sans Devanagari** as script fallbacks so client names and messages render correctly. Load only these weights, with `font-display: swap` and preloading of Plex Sans 400 and 600.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 56 / 60 (clamp 40 to 56) | 700 | Landing hero only |
| `h1` | 30 / 36 | 700 | Page titles |
| `h2` | 22 / 28 | 600 | Section titles |
| `h3` | 17 / 24 | 600 | Card titles |
| `body` | 15 / 24 | 400 | Default text |
| `body-sm` | 13 / 20 | 400 | Table cells, helper text |
| `label` | 12 / 16 | 500 | Field labels, pills (sentence case) |
| `figure-xl` | 36 / 40 | 600, tabular | Hero KPI figures |
| `mono` | 13 / 20 | 400 | Identifiers |

All figures use `font-variant-numeric: tabular-nums`, right alignment in tables, Indian digit grouping (₹12,34,567.00) and a consistent two-decimal rule in reconciliation and the 3B worksheet. Negative amounts use a minus sign and `--mismatch`, never brackets. Sentence case everywhere; no all-caps, no letter-spaced eyebrows.

### 6.4 Space, layout, shape, depth

- 4 px base; spacing tokens 4, 8, 12, 16, 20, 24, 32, 40, 56, 80.
- 12-column grid with 24 px gutters on desktop; content max width 1360 px for workspaces, 1040 px for settings and forms.
- Radius tokens: 6 px (inputs, pills), 10 px (buttons, cards), 16 px (dialogs, sheets).
- Elevation: borders do most of the work. Three shadow tokens only, from `beautiful-shadows`: `shadow-1` (popovers), `shadow-2` (dialogs, sheets), `shadow-drag` (a row or card being dragged).
- Ledger motif: data tables use 44 px rows separated by `--rule` hairlines, with a 1 px `--rule-strong` rule under the header. No zebra stripes. The period header uses a single vertical `--brand` margin rule, 2 px wide, at its left edge: the only decorative use of brand red inside the app.

### 6.5 Components and states

Build once in `client/src/components/ui/` and reuse everywhere: Button (four variants, three sizes, loading), form controls, MonthPicker, FileDrop (drag, browse, per-file progress and validation), Tabs, Dialog, Sheet, Popover, Tooltip, Toast, CommandMenu, Skeleton, EmptyState, ErrorState, StatusPill, PeriodRail, Money (format, colour and tooltip with exact paise), GSTIN (mono, copy button, validity tick), DataTable (virtualised, sortable, column resize and visibility, bulk select, sticky header and first column, keyboard row navigation), MatchPair (the two sides of a reconciliation match with a difference bar), TraceLink (every derived figure links to its source lines), KPI, ChartCard, PageHeader, FilterBar, Timeline. Every interactive component has visible hover, active, focus-visible (2 px `--primary` ring with 2 px offset), disabled and loading states, and 44 px minimum touch targets on phones.

### 6.6 Motion system (GSAP)

Motion explains what changed; it never decorates. Put the tokens in `client/src/motion/tokens.ts`:

| Token | Value | Use |
|---|---|---|
| `dur.xs` | 0.12 s | Hover, press, toggles |
| `dur.sm` | 0.2 s | Tooltips, pills, small state changes |
| `dur.md` | 0.32 s | Dialogs, sheets, list inserts, tab content |
| `dur.lg` | 0.5 s | Signature moments in the app |
| `dur.hero` | 0.9 to 1.2 s | Landing page only |
| `ease.enter` | `power2.out` | Things arriving |
| `ease.exit` | `power2.in` | Things leaving |
| `ease.emphasis` | `expo.out` | Signature moments |
| `stagger` | 0.035 s, max 12 items | Lists and grids |
| `distance` | 8 to 16 px | Entrance offsets |

**Primitives** (in `client/src/motion/`, all built with `useGSAP` and scoped refs so they clean up on unmount): `<Reveal>` (fade and rise on mount or when scrolled into view), `<Stagger>`, `usePageTransition` (opacity plus 6 px rise, 0.2 s, never blocking input), `useFlipList` (GSAP Flip for reordering and regrouping), `<DrawLine>` (DrawSVG), `<Stamp>` and `useCountTo` (allowed only for the single hero figure of a moment, never on every KPI).

**Signature moments:**
1. **Matching:** when matches are accepted, each books row and its 2B row slide together with Flip into the Matched group, a thin `--matched` line draws between them (DrawSVG, 0.32 s), and the status totals update with a short `useCountTo`. Bulk accepts of more than 50 rows skip per-row animation and animate the totals only.
2. **Ready to file:** when a partner approves, a brass "Ready to file" stamp presses onto the period header (scale 1.15 to 1, rotation −6° to −3°, `ease.emphasis`, 0.5 s) and the PeriodRail advances.
3. **Exceptions cleared:** when a period's last exception is resolved, the exception counter flips to a `--matched` check.
4. **Imports:** real byte-level progress bars, and parsed row counts that tick up from the server's progress events.

**Rules:** animate only `transform` and `opacity` (plus SVG stroke for DrawSVG); never animate layout properties; nothing in the app runs longer than 0.6 s except the stamp; motion never delays input or navigation; use `gsap.matchMedia()` so `prefers-reduced-motion: reduce` turns every tween into an instant state change and disables ScrollTrigger scrubbing, Lenis and 3D animation; no infinite loops in the app; kill ScrollTriggers on route change.

### 6.7 3D system (React Three Fiber)

3D lives only where it earns its place: the landing hero, the sign-in and sign-up side panel, and the onboarding finish screen. Never inside working screens.

- **The scene, "The ledger that closes itself":** a closed red cloth ledger with a brass clasp rests on a paper surface; above it float stacked invoice sheets and bank statement strips. On the landing page, ScrollTrigger scrubs a timeline: sheets pair up two by two, settle into the open ledger, the ledger closes, the clasp clicks, and a brass "Ready to file" stamp lands. On sign-in it idles gently (slow float, pointer-reactive tilt of up to 6°). On the onboarding finish screen it plays the close once.
- **Build:** procedural geometry (bevelled boxes, paper-rough planes) or one GLB under 400 KB with Draco or Meshopt; matte paper and cloth, one brass metal; a soft key light, a rim light and a drei contact shadow; colours from the tokens.
- **Performance:** lazy-load the 3D chunk after first paint (keep it under 220 KB gzip); `<Canvas dpr={[1, 1.5]} frameloop="demand">`, invalidating only while animating; pause when off screen; no post-processing; target 60 fps on a mid-range Android phone.
- **Fallbacks:** if WebGL is unavailable, `prefers-reduced-motion` is set, Save-Data is on, or the device reports 4 GB of memory or less, show a crisp static poster image of the same scene (render it once from the scene and ship it as WebP). The page's largest contentful paint never waits for 3D.

### 6.8 Icons, illustration and imagery

lucide-react icons at 1.5 px stroke, 16 or 20 px, in `--ink-2` unless they mark a status. Empty states use small custom line illustrations drawn in SVG with the same stroke, using `--rule-strong` and one accent token. No emoji, no stock photos, no AI-generated people.

### 6.9 Enforcement and the living style guide

1. **Single source:** `client/src/styles/tokens.css` defines every CSS variable for both themes; `tailwind.config.ts` **replaces** (not extends) the colour, font size, radius, shadow and spacing scales with these tokens, so off-system values cannot be used.
2. **Lint:** `npm run lint:design` fails the build on hex, `rgb()` or `hsl()` literals and pixel font sizes anywhere outside `tokens.css`, `DESIGN.md` and the 3D scene's colour import, and on Tailwind arbitrary values (`[#...]`, `[13px]`); `eslint-plugin-tailwindcss` with no-custom-classname; a check that every `gsap.to`/`from` call uses tokens from `motion/tokens.ts`.
3. **Living style guide** at `/app/design-system`: every colour with its contrast ratios, the type scale, spacing, radius and shadows, every component in every state (light and dark), the motion primitives with replay buttons, and the 3D scene with its fallback poster.
4. **Visual regression:** Playwright screenshots of the style guide and ten key screens in both themes; any unexpected difference fails the test suite.
5. **Design conformance check** after every phase: tokens only; components from `ui/` only; type tokens only; one brass highlight per view; motion uses primitives and respects reduced motion; no 3D outside the three allowed places; all states present. Log results in `docs/DESIGN_CONFORMANCE.md`.

---

## Requested provider attribution — 4 December 2026

Lekka Close remains the product identity. A shared, non-interactive `mydesignnexus` watermark sits in the small top-centre header safe area, below modal overlays and outside the tab order. It uses existing paper, rule, ink-2, label, spacing and radius tokens, no animation, and never intercepts input. A normal-flow footer provides the fully readable credit and HTTPS external link with a minimum 44px target, visible focus, wrapping on narrow screens and clearance from the fixed workspace sidebar/mobile navigation. The watermark is decorative; the footer is the accessible attribution. The genuine product film receives the same small wordmark in its top-centre header whitespace, not over financial figures or captions, so it persists in native fullscreen. The video watermark uses the available local Noto Sans fallback; the application's existing IBM Plex typography stays unchanged.

The live watermark safe area is an explicitly reserved `--s6` (24px) top strip, not an overlay on content. Body and fixed/sticky header offsets keep controls and figures below it. Modal overlays remain above the mark. This small addition is the requested attribution, not a change to the product navigation or branding.

Measured provider-credit contrast on the actual paper background: light: credit 5.79:1 and default link 9.34:1; dark: credit 8.20:1 and default link 8.22:1. All exceed 4.5:1. The focus ring was checked with keyboard input; the pointer was moved away before default-state measurement.

## WhatsApp contact and expanded tour — 4 December 2026

The existing global attribution note gains a distinct, normal-flow external link: “Contact us on WhatsApp: +91 8861 241984”, opening `https://wa.me/918861241984` without sending a message. It shares the established primary-link tokens, visible focus and 44px minimum target; wrapping and workspace/mobile-navigation clearance are retained. No floating chat widget, new colour, animation or product-identity change is introduced.

The expanded native player retains its immediate-after-hero placement, controls, captured poster, no autoplay, initial `preload="none"`, recovery and transcript. Thirty chapter labels wrap in full rather than ellipsize, with token-based minimum touch targets. The narration uses clear, measured English; its actual word timestamps determine captions and the corresponding on-screen filter, search and dialog actions. A persistent film wordmark occupies only the reserved top strip. Earlier short recordings retain every original UI pixel inside new paper-coloured provider/contact bands; no financial figures or controls are covered.
