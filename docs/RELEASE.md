# Release and verification

## Environments

- Local: `pnpm dev`, normally `http://127.0.0.1:5173/`.
- TEST: an isolated Actions runner serves the downloaded `site-<PR-head-SHA>` artifact at `http://127.0.0.1:4173/hotteok-map/` for the job lifetime. This is ephemeral, job-local TEST, not a persistent public TEST website.
- LIVE: GitHub Pages at `https://keenranger.github.io/hotteok-map/`, publishing from the `main` push workflow only.

This new project has no separate persistent provider TEST site. The isolated TEST job is deliberately distinct from building and publishing. It has no repository write permission, provider credentials or external hosting. Do not describe its checks as public availability or browser verification.

## Ordered gates

1. Complete local source review and checks. Independently review the actual local diff before publishing.
2. Make a signed, scoped task-branch commit and ordinary PR when authorized. Record the PR and exact head SHA.
3. CI checks out `pull_request.head.sha`, not the synthetic merge revision. It runs types/lint/format/tests/build and records `revision.json` plus file hashes. The `site-<SHA>` artifact is retained for 14 days; the job summary records its artifact digest.
4. The separate `test-runtime` job downloads that artifact, verifies every SHA-256 entry, starts an HTTP server under `/hotteok-map/`, and compares every served file byte-for-byte. Record the Actions run, exact SHA and artifact digest. Re-run affected gates if source changes.
5. A browser executor downloads the same artifact for interactive and visual verification (below). CI HTTP checks alone do not pass this gate. Preserve evidence outside Git; use supported GitHub attachments for requested PR screenshots.
6. Once reviews/checks/TEST pass and merge is authorized, merge normally. `main` runs checks and the isolated runtime verification again. Only the `main` push path can package and deploy Pages. Feature branches and manual workflow dispatch cannot deploy LIVE.
7. Verify LIVE `revision.json` against the merge SHA and inspect the changed behavior. Record the Pages deployment identity and previous revision. Do not declare LIVE complete from a green deploy job alone.

Workflow concurrency separates event types. A manual run cannot cancel a main push, and main push runs do not cancel an active publication. PR checks can cancel superseded runs.

## Reproduce a PR artifact

Download the `site-<exact-head-SHA>` artifact from the relevant Actions run. The artifact contains only the static site, `revision.json` and `SHA256SUMS`; it contains no dependencies or credentials. Keep its downloaded path and digest with the evidence.

```sh
# From the extracted artifact directory on Linux:
sha256sum -c SHA256SUMS
# On macOS, use shasum -a 256 -c SHA256SUMS instead.
# Place the extracted files in <test-root>/hotteok-map/ and serve the parent:
python3 -m http.server 4173 --bind 127.0.0.1 --directory <test-root>
```

Open `http://127.0.0.1:4173/hotteok-map/`. Check the serving revision at `revision.json`. Relative asset URLs must load at that path without a build or path rewrite. Do not rebuild for the browser pass; use the artifact that TEST served.

## Interactive verification scope

- Desktop and a narrow mobile viewport: nationwide movable/zoomable map, visible OSM attribution, left list/mobile lower sheet, search/filter controls, no horizontal overflow.
- Search a known vendor by region/name/menu; pan the map to confirm the bounds-filtered list; select list item and map pin; confirm detail address/source/date/precision and directions destination.
- Request location once, verifying optional permission denial messaging and distance sorting when allowed. Do not grant unrelated permissions or imply mocked geolocation is physical GPS proof.
- New report by manual address, optional map click and keyboard center selection, clear-point action, correction and closure report. Preview title/body, public/login/final-submit notice, URL encoding and copy fallback. Stop before final GitHub issue submission unless explicitly authorized.
- Keyboard navigation, native dialog Escape/focus return, form labels, visible focus and Korean IME composition. These checks do not require enabling system assistive technology outside scope.
- Unmatched search and tile-request failure: usable fallback list and address-only report. External tile/font/source services are independent of static hosting.

## Status of this implementation task

Local implementation and targeted checks are the authorized endpoint for the worker. PR, independent review, artifact-backed TEST, merge, Pages publication and LIVE verification remain coordinator-owned gates. No live deployment is asserted by source files or this document.
