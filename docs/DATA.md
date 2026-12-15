# Data and moderation

## Schema

Each record in `src/data/shops.json` contains:

| Field | Meaning |
| --- | --- |
| `id` | Stable unique slug, retained when correcting the record |
| `name` | Vendor name |
| `address` | Public vendor address, never a contributor's private address |
| `region` | Human-readable region used by the region filter |
| `lat`, `lng` | WGS84 map location |
| `menu` | Plain text summary of hotteok and other relevant menu items |
| `sourceUrl` | Public HTTP(S) source supporting the record |
| `checkedAt` | Date the public source was checked, `YYYY-MM-DD` |
| `precision` | `exact` for a source-provided vendor location; `approximate` for an estimated/address-based position |

`checkedAt` describes a source review, not a visit or a real-time opening check. All records show a reminder to confirm opening status. Approximate positions are explicitly labelled in list and detail views. Do not fabricate business names, menus, opening status, coordinates or source links. Do not infer a precise location from an imprecise address.

The current dataset has 13 records using OpenStreetMap coordinates only, distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [coordinate provenance](COORDINATES.md). `sourceUrl` supports business facts and does not imply that the linked publisher supplied the coordinates. Approximate records use address search, never a coordinate-based directions destination.

## Review a public issue

1. Check whether the issue is a new vendor, correction or closure. Search existing IDs and addresses for duplicates.
2. Confirm a public source or clearly documented first-hand report, source-check date, vendor address and coordinate precision. Keep short factual summaries; do not copy photos, long descriptions or a third party's database. If evidence is insufficient, request clarification in the issue before changing data.
3. Remove personal information from proposed data. A public issue can expose personal information; do not transfer it to the site or add contributor details. Escalate removal needs to a repository owner.
4. For a correction, retain the vendor ID and update supported fields. For a confirmed closure, remove the active record and preserve the reason/source in the data PR and issue; the map has no current-status promise.
5. Submit a normal data PR linking the issue. Run `pnpm check`, `pnpm test` and `pnpm build`, inspect the changed marker/list/details, then follow PR review and TEST gates in `RELEASE.md`.
6. After the approved change is merged and LIVE is verified, close the issue with the data PR and serving revision. Issue creation alone never edits map data.

GitHub report URLs are assembled through `URL` and `URLSearchParams`. User-provided text is rendered with DOM text/value properties. The site does not hold GitHub tokens or submit issues through an API. Report titles and bodies are previewed before the user opens GitHub; clipboard failures leave selectable plain text. Contributor location is included only when the person explicitly picks a point in the report map.

When an encoded issue URL exceeds the app's conservative 7,000-character threshold, the handoff opens a plain new-issue page and explicitly asks the contributor to copy the complete preview into its title and body. This is an app choice, not a claim about GitHub's maximum URL length. Content is never silently truncated.
