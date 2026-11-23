# Global Catalog Expansion — Batch 1 research

Status: Conditionally approved for production-payload preparation; no database insertion authorized

Research date: 2026-11-23

Structured manifest: [`batch-1-manifest.json`](./batch-1-manifest.json)

## Scope and result

This package covers the 11 proposed Basic Ships, four new MuseumSites, and reuse of the existing Portsmouth Historic Dockyard record. It verifies identity, preservation continuity, site association, current visitor status, coordinates, slugs, deterministic IDs, and concise original summaries. It does not change Seed, the application, or any database.

All 15 proposed records meet the approved Basic evidence standard. No record needs an `UNKNOWN` status on the evidence reviewed: the three access questions left open by Phase 1 were resolved by current official pages. These are dated operational findings, not real-time guarantees, and must be refreshed before insertion if the batch is not implemented within the normal 90-day window.

| Group | Proposed status on 2026-11-23 | Evidence outcome |
| --- | --- | --- |
| Portsmouth Historic Dockyard Ships | `OPEN` | HMS Warrior, HMS M.33, and the Mary Rose Museum each have entity-specific current opening evidence. |
| The Historic Dockyard Chatham and its three Ships | `TEMPORARILY_CLOSED` | The normal attraction is in its published winter closure. A separately ticketed Christmas event does not open the ships or wider galleries. Full reopening is announced for 2027-02-11. |
| Charlestown Navy Yard | `OPEN` | The NPS visitor operation remains available on its published seasonal schedule. |
| USS Constitution | `OPEN` | The U.S. Navy publishes current public-tour hours and operational/security caveats. |
| USS Cassin Young | `TEMPORARILY_CLOSED` | NPS explicitly closes the ship from November 12 through May 28. |
| JMSDF Kure Museum and Akishio | `OPEN` | Japan's defense authorities list the museum and actual submarine interior as open. Planned January–March 2027 exterior repainting does not close the museum or submarine interior according to the official notice. |
| Australian National Maritime Museum and two Ships | `OPEN` | The Museum and both vessel pages say open daily, while warning that individual vessel availability can change for work, tides, heat, or safety. |

## Coordinate QA

The four new map markers represent MuseumSites, never individual Ships. Coordinates are six-decimal points checked against an official entrance or the actual visitor building footprint.

| MuseumSite | Proposed coordinate | Point represented | Provenance |
| --- | --- | --- | --- |
| The Historic Dockyard Chatham | `51.396450, 0.529500` | Western Avenue visitor entrance | Operator directions and visitor map; geolocated entrance record linked in the manifest |
| Charlestown Navy Yard | `42.373250, -71.056600` | Building 5 Visitor Center beside Gate 1 | NPS Building 5 and directions pages; OpenStreetMap node `12772773132` |
| JMSDF Kure Museum | `34.242220, 132.555360` | Museum building footprint at the official address | Japanese government address; OpenStreetMap way `170619754` |
| Australian National Maritime Museum | `-33.869380, 151.198740` | Main museum building footprint at 2 Murray Street | Museum visitor address; OpenStreetMap way `16598528` |

All points are within valid world bounds and correspond to the intended shared MuseumSite. Chatham deliberately uses the public Western Avenue entrance rather than the tenant-only Main Gate.

## Identity, authenticity, and duplicate review

- Mary Rose is classified as an **original preserved vessel** with Prisma preservation status `PARTIALLY_PRESERVED`. The record describes the conserved surviving starboard hull and museum display, not a boardable intact ship.
- HMS Warrior, HMS Gannet, and USS Constitution are **restored/reconstructed originals** with documented preservation continuity. They are not replicas.
- The other seven Ships are **original preserved vessels**.
- `hms-warrior-1860` and `hms-gannet-1878` retain year-qualified slugs to avoid collisions with other ships bearing those names. Display names need not contain the year.
- `hms-m33` retains the period-free slug and adds `HMS M33` as an alternate form while the display name remains the operator's `HMS M.33`.
- Official operators use **HM Submarine Ocelot** and **HMAS Vampire (II)**. Those forms are proposed as display names; `HMS Ocelot` and `HMAS Vampire` remain searchable alternate names.
- Japanese government English material identifies the submarine as **Akishio SS-579**, without an English service prefix. The manifest proposes `Akishio (SS-579)` as the evidence-led display name and retains `JS Akishio` and `Akishio` as alternate searches. This is an editorial naming decision, not an identity uncertainty.
- No proposed slug or deterministic ID collides with the checked-in nine-Ship/seven-site Seed source. Name-only duplicate risk is handled by the canonical forms and identifiers above.

## Portsmouth reuse and preservation of existing content

`portsmouth-historic-dockyard` is an existing Enriched MuseumSite and must be reused, not inserted or rewritten. Its current ID, descriptions, coordinates, status, image, and HMS Victory relationship remain unchanged. The three new Ships reference the existing site slug; the relational insertion creates their associations without replacing existing site content.

The production Seed's current `shipSlugs` list is not an instruction to update the site during controlled insertion. The prepared insert system resolves the database relation from each Ship's `siteSlug`, so HMS Victory remains associated and no site update is required.

## Material exceptions for editorial review

1. **Canonical display names — resolved.** Product review accepted `HM Submarine Ocelot`, `HMAS Vampire (II)`, and `Akishio (SS-579)`. `HMS Ocelot`, `HMAS Vampire`, and `JS Akishio` remain searchable alternates. No slug changes are authorized.
2. **Time-sensitive closures.** Chatham and all three ships are currently `TEMPORARILY_CLOSED`; USS Cassin Young is also `TEMPORARILY_CLOSED`. These values are correct for the research date but require a release-time refresh. Chatham's announced 2027-02-11 reopening is preserved as research evidence, not a guaranteed future state.
3. **Australian daily availability.** `OPEN` is supported separately on both official vessel pages, but current construction and ordinary safety/heat/tide conditions can change same-day boarding. The Basic summaries make no access promise; the dated source notes carry the caution.
4. **Optional insertion fields — resolved for preparation.** The production payload persists the four verified addresses through a focused optional `address` extension. Preservation/authenticity classifications remain research metadata. Status notes and expected reopening fields are not added to the Basic payload. No schema change is needed.
5. **Batch authorization.** Payload preparation now has an exact Batch 1 allowlist and project-identity check for read-only preflight. Remote database writes still require separate explicit authorization.

No candidate is blocked by uncertain identity, authenticity, association, location, or essential Basic evidence.

## Insertion readiness

The research has been converted into an allowlisted `CatalogInsertionBatch` for dry-run and read-only preflight. It is ready for final payload verification, not execution:

- 11 deterministic Ship IDs and four deterministic MuseumSite IDs follow the Phase 2A helpers.
- `portsmouth-historic-dockyard` is the only reused site.
- all new sites use `/placeholder-site.svg` and all Ships use `/placeholder-ship.svg`;
- all non-`UNKNOWN` statuses have a dated official source;
- summaries are original and do not promise accessibility, ticket inclusion, or access to particular compartments;
- all site associations are verified and shared-site markers remain site-level;
- no Seed, database, image, relationship, or application change was made during research.
