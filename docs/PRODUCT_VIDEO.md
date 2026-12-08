# Lekka Close product walkthrough

Production date: 4 December 2026. This is the requested genuine screen-recorded product tour, not a generated interface, and not certification of the original production acceptance checklist.

## Finished film

The final file is `Lekka-Close-Product-Walkthrough.mp4`: 141.72 seconds (displayed as **2 min 22 s**), landscape 1440×810 at 30 fps, H.264/yuv420p, AAC mono English narration, embedded English soft subtitles and eleven MP4 chapters. It is 8,605,565 bytes, with SHA-256 `263836c8bee99ae30b6b0aa10b925cd0df95b854f234619a724969bd45161653`. There is no background music. The measured narration source is 123.72 seconds; ten 1.5-second chapter reading pauses and a three-second closing hold produce the finished timeline.

The source is actual headed Chromium app pixels captured through Xvfb and FFmpeg x11grab. Eleven fresh source clips are duration-checked and hash-identified; the two previous short recordings are not reused. The film visits the practice dashboard and month selector, client search and checklist, documents and import controls/history, purchase/GSTR-2B filters and search, bank review and rules, sales/draft worksheet/source trace, review and simulated queries, the separate client portal, calendar/reports/activity/team/compliance, and the administration Organisations view.

The full audio narration is preserved in `product-video/narration.json`; measured clip joins are in `product-video/timeline.json`. English captions contain 44 cues aligned from the actual speech transcription rather than arbitrary equal intervals.

## Landing integration

`ProductWalkthrough` is the first sibling immediately after the existing landing hero and before its scroll cue. The existing hero, workflow and product design are preserved. The player offers native inline controls and fullscreen, no autoplay, `preload="none"`, a real captured poster, enabled English captions, eleven intentional seek/play buttons, a complete expandable transcript, a direct MP4 link and retry/download recovery.

| Asset | Durable browser path |
|---|---|
| Final privacy-redacted MP4 | `/manus-storage/public/Lekka-Close-Product-Walkthrough_5237234a.mp4` |
| Actual-frame poster | `/manus-storage/public/Lekka-Close-Product-Walkthrough-poster_a0600725.webp` |
| English captions | `/captions/product-walkthrough.en.vtt` |
| Chapter track | `/captions/product-walkthrough.chapters.vtt` |

Large media is in managed project storage, not Git or the deployed container. The small VTT tracks are served from the app origin: the verified managed CDN does not advertise CORS, so cross-origin caption tracks would be unreliable. Media/image CSP adds only the actually resolved managed CloudFront origin, without a wildcard. Neither secrets nor expiring signed URLs are committed.

## Safety and truthful boundaries

Navigation and filtering were read-only. No financial decisions, source records, messages, jobs or locked periods were changed; normal demo sign-ins created ordinary audit/session records. Capture guards blocked business mutations and token/outbox views; authentication and role switches occurred off-camera. The final-frame review covered the opening, reconciliation, worksheet trace, portal and closing.

An unrelated, non-demo workspace identity appeared in the original administration capture. The finished final chapter applies a deterministic strong privacy blur only to that row; all other real pixels and interactions remain unchanged. The page discloses the redaction. The preliminary upload was moved to exact top-level private review storage, deleting its public source and requesting CDN invalidation. A follow-through request to the retired public key ends in 403, and the private gateway path returns 404. Only the inspected redacted replacement is linked from the app.

The narration explicitly states that data is fictional, nothing is filed, the worksheet is an incomplete draft illustration for professional review, messages are simulated and job examples are not executed background jobs. It does not present read-only viewing as a completed import, financial decision, tax filing or scheduler execution.

## Reproducibility and evidence

- `scripts/record-product-video.py` — real screen capture and read-only/privacy guards.
- `scripts/assemble-product-video.py` — actual-speech alignment, pauses, real-footage assembly, limited privacy blur, narration loudness normalization, captions, chapters and real-frame poster. `--reuse-cuts` reuses only already-verified unchanged earlier chapters and always rerenders the redacted admin chapter.
- `scripts/verify-product-video.py` — stable-Preview real-media/player checks; no authentication, business mutation or visibility change.
- `product-video/capture-evidence.json` — eleven source durations/hashes, zero financial mutations/errors, and explicit post-capture privacy review scope.
- `product-video/media-probe.json` and `embedded-chapters.json` — final stream inspection and all eleven embedded MP4 chapters.
- `product-video/media-origin.json` and `preliminary-media-protected.json` — verified origin and preliminary-object protection results, without signed URLs.
- `evidence/product-video-browser.json` and `product-video-*.log` — actual integration and affected automated checks, reported separately in `TEST_REPORT.md`.

A full FFmpeg audio/video decode of the privacy-redacted MP4 passed. Relevant captured frames were inspected visually. This scoped video verification does not close the original all-route/theme/stress, financial-engine, transactional/security, screen-reader, performance or deployed production-acceptance findings in `AUDIT_REPORT.md` and `ACCEPTANCE.md`.

The user explicitly approved publishing this update. Save the checked canonical checkpoint and use the separate managed publication receipt as the authority for deployment success; preserve owner-private site visibility and private API protection.

## Requested mydesignnexus derivative — 4 December 2026

The subsequent user request adds provider attribution without regenerating or rerecording the interface. `Lekka-Close-Product-Walkthrough-mydesignnexus.mp4` is derived solely from the verified privacy-redacted master above. A small `mydesignnexus` wordmark is burned into existing top-centre header whitespace, clear of financial figures, English captions and native controls; it remains visible in fullscreen and downloads. The original master and historical manifest are preserved. The derivative retains all 4,250 frames at 1440×810/30fps, a 141.72-second movie duration, identical AAC elementary audio bytes, identical decoded soft captions, and all eleven unchanged MP4 chapters. Full picture/audio decode passed. Opening/poster and closing privacy-redacted frames were visually inspected. Its file is 5,838,088 bytes, SHA-256 `706539e5fdffbed5fab607d0448bafc786413824388f603ce1c9f099fefef330`.

| Branded asset | New immutable managed path |
|---|---|
| Redacted, branded MP4 | `/manus-storage/public/Lekka-Close-Product-Walkthrough-mydesignnexus_ca7658fe.mp4` |
| Branded actual-frame poster | `/manus-storage/public/Lekka-Close-Product-Walkthrough-mydesignnexus-poster_068fc98a.webp` |

`scripts/watermark-product-video.py` performs this reproducible bounded edit and fails closed on an unreviewed source hash. `product-video/branded-manifest.json` records source/output hashes, unchanged audio/caption hashes, unchanged chapter timing and decode results. The enabled same-origin caption/chapter VTTs, narration transcript, eleven seek positions, player behaviour and strict managed-media CSP are unchanged. All 24 actual stable-Preview media/player checks passed again against these branded assets; see `evidence/branding-product-video-browser.log`. These checks do not close any original production-acceptance gap. The user separately approved publishing this branding update; a current managed publication receipt remains the authority for live status and owner-private visibility.

## Expanded feature tour and all-recording attribution — 4 December 2026

This further update replaces the eleven-chapter landing film with a thirty-chapter tour of the implemented demo features. `product-video/feature-tour-narration.json` contains the full script; `feature-tour-timeline.json` records unique actual-ASR boundary matches, source ranges, 30fps chapter starts, a half-second voice lead and a three-second closing hold. The measured timeline is **401.566666667 seconds (approximately 6 minutes 42 seconds)**, from 366.64 seconds of original speech, with 126 actual-word-timed English caption cues. The same clear, measured Charon/en-IN voice is retained across both narration halves.

Coverage includes demo sign-in/roles, new-firm form and guided setup, recovery, dashboard/month, client search/details, checklist/stages, period documents, imports/sample controls, reconciliation filters/search/local selection, bank review, unsaved rules form, sales, traced draft worksheet, review, unsent query draft, separate client portal/requests/documents, calendar/list view, reports, activity search, firm/compliance/team/account/data safeguards, design/themes, administration and provider/WhatsApp contact. It explains implemented demo features, not unfinished original production requirements. The script retains draft/professional-review, no-filing, simulated-delivery and non-executed-job boundaries.

`record-feature-tour.py` schedules local-only actions from actual word onsets. Off-camera ordinary demo sign-ins create sessions/audit records; no financial decisions, source uploads, rule saves, invitations, reset requests, messages, period changes or workspace resets are submitted. Unrelated admin identity rows are strongly blurred before recording begins, with an explanatory note; token/outbox routes are never recorded. The assembler fails closed on incomplete/rehearsal/error/write evidence and verifies final audio, frame count, timed subtitles and thirty embedded chapters. Final-capture and integration results are added below only when completed.

Both historical short recordings are delivered as narrated, permanently watermarked derivatives. Their original UI pixels remain in full, surrounded by separate paper-coloured provider/contact bands. The landing scroll is piecewise retimed from actual spoken workflow-step timestamps; the matching recording keeps its original select → accept → saved-state sequence and adds only a closing hold. Immutable historical inputs, source/output hashes, durations and timing maps are recorded in `product-video/short-recordings-manifest.json`; current copies in `docs/recordings/` are branded. Historical originals remain recoverable from the prior checkpoint. Native audiovisual review confirmed clear complete speech and readable credit/contact. Its static-matching-UI claim was a false negative: inspected final frames show “1 invoices selected / Accept selected” at 4s and “Decisions saved” at 8s. No current financial write recreated that historical action.

Provider credit is `Designed and developed by https://www.mydesignnexus.in/`; the persistent wordmark is `mydesignnexus`. The closing screen and both shorts display **Contact us on WhatsApp: +91 8861 241984**. The app link opens `https://wa.me/918861241984` and sends nothing automatically. The user explicitly approved publication of this update after checks, preserving owner-private visibility.

### Final expanded-tour verification and integration

Final assembly passed full decode and exact stream/frame/chapter guards: 401.567s, 1440×810/30fps, 12,047 video frames, H.264/AAC, 126 English subtitle cues, thirty embedded chapters, 20,511,585 bytes. The actual audible/visual review reports clear complete speech, matching feature explanations and visible actions, persistent readable watermark, protected admin identity and fully narrated closing contact, with no timestamped mismatch (`evidence/contact-feature-tour-av-review.md`). Maximum recorded action scheduling lateness was 0.004s, before ordinary interaction/render latency.

The app now references `/manus-storage/public/Lekka-Close-Complete-Feature-Tour-mydesignnexus_44feeba3.mp4` and `/manus-storage/public/Lekka-Close-Complete-Feature-Tour-mydesignnexus-poster_f9cc5ccf.webp`. Small caption/chapter tracks are same-origin `/captions/lekka-close-feature-tour.en.vtt` and `/captions/lekka-close-feature-tour.chapters.vtt`. The immediate-after-hero player has thirty matching chapters and the complete script. All 25 final real browser/media checks pass, including native keyboard/fullscreen, actual final duration/dimensions, enabled 126 cues, byte-range seeking, ending, scoped axe, dark/mobile and fresh-context failure/retry. See `evidence/contact-product-video-browser.json` and `contact-product-video-browser.log`.
