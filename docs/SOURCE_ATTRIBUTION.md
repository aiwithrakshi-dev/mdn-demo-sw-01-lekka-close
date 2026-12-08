# Source attribution

> **Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus**

This identifies the requested project provider, not a replacement copyright or licence claim. Lekka Close remains the product name. Existing third-party authors, copyright notices and licences are preserved.

## Visible application attribution

One shared `ProjectAttribution` component is mounted outside routed suspense and error content. It supplies a non-interactive `mydesignnexus` watermark in a reserved 24px top strip and a normal-flow, keyboard-accessible design/development credit linking to `https://www.mydesignnexus.in/`. The component covers public, authentication, firm, portal, admin, not-found and application-error surfaces. Existing paper/ink light/dark tokens are reused. Fixed/sticky headers remain below the strip; the footer has 44px link targets and mobile bottom-navigation clearance. It does not intercept input, alter financial data or rename the product.

The attribution also includes a distinct link, **Contact us on WhatsApp: +91 8861 241984**, opening `https://wa.me/918861241984` without sending a message. Both links have their own visible accessible names and 44px targets.

The earlier genuine product film received a burned-in wordmark without changing its audio, captions or chapters; its [historical derivative manifest](product-video/branded-manifest.json) is retained. The new thirty-chapter tour and both current short recordings carry permanent `mydesignnexus` attribution and provider/contact details. See [product video](PRODUCT_VIDEO.md) for current coverage, actual-audio alignment and safety evidence.

## Source coverage and maintenance

[`scripts/source-attribution.py`](../scripts/source-attribution.py) is a dependency-free, idempotent source-comment codemod. It reads Git-tracked paths, preserves source prologues and existing author/licence comments, and writes a paths/counts-only [coverage manifest](evidence/source-attribution.json). New files must be added to the Git index to join that check.

```sh
python3 scripts/source-attribution.py              # apply missing project comments and update evidence
python3 scripts/source-attribution.py --check      # fail on an eligible tracked source without credit
python3 scripts/source-attribution.py --dry-run    # report planned changes without writing
python3 scripts/source-attribution.py --self-test  # in-memory comment/prologue/idempotence checks
```

Final coverage before checkpoint: **172 supported tracked source files, 171 eligible/credited, one generated-file exclusion, zero eligible files uncredited**. The three additional feature-tour/short-recording scripts are included. The app root, media-data module, assembly scripts and all supported new first-party source are covered. The manifest contains exact paths, not credentials or source contents.

Supported formats: `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.css`, `.py`, `.sh`, `.bash`, `.zsh`, `.fish`, `.html`, plus `Dockerfile`. Supported root configuration and test sources are included.

## Comment dialects

- TypeScript/JavaScript: `// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus`
- CSS: `/* Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus */`
- Python/shell/Dockerfile: `# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus`
- HTML: `<!-- Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus -->`

Shebangs remain first; Python encoding prologues, Docker syntax directives and the HTML doctype retain their required placement. Source line endings are preserved. A completed rerun changes no source files; check/dry-run modes do not write source or evidence.

## Intentional exclusions

Generated/vendor/installed/build paths (`client/public/__manus__/`, `dist/`, `build/`, `coverage/`, `.next/`, `.webdev/`, `node_modules/`) remain untouched. The only tracked supported-file exclusion is generated `client/public/__manus__/debug-collector.js`. Lockfiles, JSON and other non-comment formats are credited centrally here and in README rather than corrupted with invalid comment syntax. Environment secrets and binary files are not read or changed. Applied SQL migrations and generated migration metadata are not rewritten; their immutable history is preserved. No licence, author claim, database data, financial figure, permission, authentication policy or publication visibility is changed by the source-comment pass.

This scoped branding delivery does not close original production-audit or acceptance gaps in [AUDIT_REPORT.md](AUDIT_REPORT.md) and [ACCEPTANCE.md](ACCEPTANCE.md).
