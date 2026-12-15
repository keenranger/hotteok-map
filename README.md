# Hotteok Map

A Korean, mobile-first hotteok vendor map, with community submissions through public GitHub Issues. The site is a static Vite/TypeScript app using Leaflet. No backend, API key or login is needed to browse.

## Local development

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm check
pnpm test
pnpm build
pnpm preview
```

Node 24 and pnpm 10 are used in CI. Vite emits relative asset paths, supporting both GitHub Pages `/hotteok-map/` and isolated TEST paths. Do not open `index.html` using `file://`; use the HTTP development or preview server.

## Features

- A real draggable, zoomable national map, with synchronized vendor list and keyboard-accessible alternatives.
- Search across region, name, address and menu; region and current-map filters.
- Optional, explicitly requested geolocation for distance sorting. Coordinates stay in page memory, are not stored, and are not automatically attached to reports.
- Source links, source-check dates, location precision and external Kakao Map directions. A source-check date is not proof that the shop is currently open.
- New vendor, correction and closure reports, including optional manually selected map coordinates. Manual address reporting works without a map.
- Report preview, safely encoded GitHub issue URLs and a copy/manual-copy fallback. Reports are public, require GitHub login and a final user submission on GitHub. Reports do not update the map automatically.

## Data and moderation

`src/data/shops.json` contains 13 source-checked records; synthetic fixtures live only in tests. All coordinates come from OpenStreetMap and are distributed under ODbL 1.0. See [coordinate provenance](docs/COORDINATES.md) and [data and moderation](docs/DATA.md) before accepting a report. Business-information source links are separate from coordinate sources. Public sources can be stale, so visitors should check opening status before travelling. Approximate locations open address search rather than a precise coordinate destination.

## TEST and LIVE

See [release and verification](docs/RELEASE.md). PR jobs have read-only repository permissions and do not publish a public site. CI preserves the exact PR-head build as a downloadable artifact; an isolated TEST job serves it at `/hotteok-map/` and verifies HTTP bytes against SHA-256 manifests. Browser behavior must be verified separately using that same artifact. Only a push to `main` can publish GitHub Pages.

Planned LIVE: <https://keenranger.github.io/hotteok-map/>. This README does not assert that a deployment has occurred.

## Attribution and privacy

Map rendering: [Leaflet](https://leafletjs.com/), BSD-2-Clause. Map data and standard tiles: [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, with visible attribution on both maps. See [third-party notices](THIRD_PARTY_NOTICES.md). The original hotteok SVG is drawn for this project; it is not copied from a benchmark service.

Tiles are requested on demand from `https://tile.openstreetmap.org/{z}/{x}/{y}.png`; there is no prefetch, bulk download, offline cache or service worker. Tile service availability is not guaranteed. Increase capacity using a provider appropriate to traffic before high-volume use; follow the [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/). A failed map background leaves search and the vendor list available.

The page loads fonts from Google Fonts and tiles from OpenStreetMap, so those providers receive ordinary network requests. A location request moves the map to your vicinity; tile requests reflect the viewed area. Source and directions links open their providers only when selected. No analytics, cookies, local storage or account credentials are added by this app.

The map-first discovery and community reporting concept was informed by [가슴속3천원](https://web.threedollars.co.kr/); its branding, artwork, layout and vendor database were not reused.
