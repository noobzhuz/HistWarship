# Global catalog expansion — Phase 1 inventory and plan

Status: Batch 4 inserted and verified; final acceptance pending
Research date: 2026-11-24
Implementation authorization: No additional catalog insertion or Supabase write

## Executive summary

The research inventory contains **111 Ship records across 89 researched MuseumSite keys**: 9 original Enriched records, 96 eligible or deferred proposed candidates, 3 needs-review candidates, and 3 excluded candidate records. The accepted catalog baseline is 52 Ships / 37 MuseumSites after Batches 1–3. The inventory is a research pipeline, not an import queue. The **49-Ship/37-site checkpoint** remains a historical implementation milestone, not an eligibility limit. Worldwide discovery continues without an arbitrary cap.

This achieves broad map-first discovery without treating record count as the goal. The shortlist adds North American, European, Asian, Oceanian, South American, and African coverage; reuses existing Portsmouth and Maritiman sites; and represents multi-ship destinations with one MuseumSite marker. The 49-Ship checkpoint is sequencing guidance, not an eligibility cap. Additional eligible vessels remain in research and may enter later approved waves.

The existing Prisma schema, detail routes, map model, and placeholder fallbacks are compatible with the approved Basic tier. Phase 2A makes nullable Seed facts genuinely optional, adds diacritic-aware search variants, and prepares a separate allowlisted insertion pipeline. No schema migration, tier column, search service, or dependency is justified. The current Step 8 updater remains update-only and must not be repurposed as a broad seed run.

Basic is approved as a public catalog tier and is now formalized in `docs/CONTENT_STANDARDS.md`. It changes completeness, not factual rigor: unsupported claims remain unset and status remains `UNKNOWN` unless current official evidence exists. The existing nine Ships and seven MuseumSites remain Enriched.

## Deliverables

- `candidate-inventory.json` — 111 record-level candidates with identity, site, source, preliminary coordinate, status, tier, wave, and uncertainty fields, plus authenticity classifications and excluded examples.
- `coverage-gap-audit/` — post-Batch-3 global gap matrix, 30 newly discovered candidates, and the evidence-led Batch 4 recommendation.
- `batch-4/` — approved 19-Ship / 16-site manifest and verified controlled insertion record.
- `launch-shortlist.md` — recommended 49-Ship/37-site launch composition and deferral reasons.
- `basic-content-tier.md` — Basic versus Enriched requirements and repository compatibility.
- `phase-2a-first-batch.md` — an 11-Ship research recommendation and its remaining evidence gates.
- This index — scope, evidence, architecture, workflow, and approval decisions.

## Inventory coverage

| Region | Published Ships | Total researched candidates | New audit candidates | Notes |
| --- | ---: | ---: | ---: | --- |
| North America | 12 published | 32 | 6 | U.S. coverage is strong; the audit adds the first Canadian candidates. Niagara remains excluded. |
| Europe | 23 published | 48 | 15 | The audit fills Nordic, Baltic, Italian, Portuguese, Slovenian, and Turkish gaps while retaining review gates. |
| East, South, and Southeast Asia | 6 published | 13 | 4 | Malaysia and Pakistan gain verified candidates; direct Chinese-source verification remains incomplete. |
| Oceania | 5 published | 6 | 1 | HMAS Whyalla adds South Australian and corvette coverage; New Zealand remains a gap. |
| South America | 4 published | 8 | 3 | ARA Uruguay and O'Brien are strong; Calderón needs authenticity and operation review. |
| Africa and Middle East | 2 published | 4 | 1 | Coverage remains weakest; SAS Durban is research-only pending current official evidence. |
| **Total** | **52 published** | **111** | **30** | **The audit adds 25 eligible, 3 needs-review, and 2 excluded records.** |

Priority totals:

- Existing: 9 Ships / 7 sites.
- Wave A: 26 new Ships / 18 new sites; cumulative 35 Ships / 25 sites.
- Wave B: 14 new Ships / 12 new sites; cumulative 49 Ships / 37 sites.
- Deferred: 11 Ships / 11 additional sites.
- Continuing discovery backlog: 20 eligible Ships / 12 additional sites.
- Coverage-gap audit: 25 eligible, 3 needs-review, and 2 excluded records across 27 new site keys.
- Excluded candidate records: U.S. Brig Niagara, Olympias, and Drazki; no catalog records are authorized solely for them.

The full research inventory has 89 researched site keys because deferred, uncertain, excluded, and newly discovered candidates remain documented. This is not a recommendation to implement them in one operation.

## Collection scope and authenticity clarification

`docs/PRD_EN.md` remains authoritative. Eligible categories include battleships, cruisers, destroyers, frigates, corvettes, aircraft carriers, submarines, amphibious ships, minesweepers, training ships, authentic historic sailing warships, and larger missile boats. The inventory must not be narrowed to the most common twentieth-century surface combatants. The PRD's exclusions remain intact for fishing and civilian ships, tugboats, merchant vessels, small patrol boats, small torpedo boats, and sites with no surviving vessel remains.

For authenticity, `candidate-inventory.json` applies these classifications:

| Classification | Current candidate count | Meaning |
| --- | ---: | --- |
| Original preserved vessel | 86 | The catalog object has verified continuity from the historical vessel. Ordinary repair and conservation do not make it a replica. |
| Restored/reconstructed original | 21 | Major restoration or reconstruction occurred, but verified original-vessel identity and preservation continuity remain. |
| Uncertain authenticity | 2 | BAE Abdón Calderón and Drazki require caution; Drazki is independently excluded by vessel type. |
| Modern replica | 2 candidate records; 9 total excluded-scope examples | U.S. Brig Niagara and Olympias are retained as excluded candidate records; other replicas remain historical exclusion examples. |

HMS Victory remains an eligible existing Enriched record as a restored/reconstructed original. USS Constitution, Mikasa, Aurora, HMS Warrior, Vasa, Huáscar, HMS Trincomalee, USS Constellation, HMS Gannet, Gorch Fock I, HNLMS Abraham Crijnssen, and HMAS Castlemaine use the same restored/reconstructed-original category. This classification records continuity; it is not a claim that every component is original.

The nine preserved exclusions are U.S. Brig Niagara, Golden Hinde, Hermione, Götheborg of Sweden, the HMB Endeavour replica, the Duyfken replica, Surprise/ex-HMS Rose, Olympias, and Drazki. Drazki is excluded by vessel type rather than replica status. Each remains documented with its source and reason.

### Eligibility changes from the clarification

- **No candidate in the original 60-record inventory became ineligible.** HMS Victory, USS Constitution, Vasa, HMS Warrior, and ARA Presidente Sarmiento remain eligible.
- **Fourteen additional candidates are clearly eligible for continued research:** Mary Rose, HMS Trincomalee, HMS Unicorn, USS Constellation (1854), HMS Gannet, Jarramas, Gorch Fock I, USS LST-325, USS LST-393, HNLMS Abraham Crijnssen, HDMS Sehested, INS Mivtach, HMCS Sackville, and HMAS Castlemaine.
- **U.S. Brig Niagara is excluded.** Product review concluded that the present vessel is predominantly a modern reconstruction with insufficient original-vessel continuity. Its evidence remains in the inventory, but no Ship or MuseumSite record may be created solely for it.
- **The other seven modern replicas remain excluded.** None has verified preservation continuity from the historical vessel it depicts. Drazki is separately excluded by vessel type.

## Source coverage and limitations

The research pass prioritized official museum, navy, government, municipal, or national-tourism pages. Exact URLs and the 2026-11-22 review date are stored per candidate.

Strong primary-source examples include:

- U.S. Navy and National Park Service for USS Constitution, USS Cassin Young, and Charlestown Navy Yard.
- Naval History and Heritage Command for USS Nautilus and the Submarine Force Museum.
- Museum operators for the major U.S. museum destinations.
- Royal Navy Museums, Portsmouth Historic Dockyard, and The Historic Dockyard Chatham.
- French museum operators for Maillé-Brézé and Le Redoutable.
- Deutscher Marinebund for U-995 and its current visitor conditions.
- Vasa Museum, Maritiman, and the Hellenic Navy.
- Japanese, Taiwanese, Korean, Indian, Indonesian, Australian, Brazilian, Argentine, Peruvian, Chilean, South African, and Israeli public or institutional sources where recorded in the manifest.

Two earlier deferred records—HTMS Maeklong and PLAN Anshan—still lack adequate current official visitor evidence. The audit also leaves BAE Abdón Calderón, Changzheng 1, and SAS Durban behind explicit evidence gates. HMAS Diamantina needs a stronger primary identity/access page. These records are not implementation-ready. Some official pages provide identity but not fresh operational evidence; those candidates use `UNKNOWN` rather than treating a live page as proof of access.

Coordinates are intentionally preliminary. OpenStreetMap search URLs provide traceable discovery references, but no coordinate should enter canonical Seed until checked against an official address, visitor entrance, or site footprint. The coordinate is for the MuseumSite marker, never for each Ship.

## Shared-site and duplicate analysis

Sixteen site keys correctly contain multiple candidate Ships:

| MuseumSite key | Ships |
| --- | --- |
| `battleship-cove` | USS Massachusetts, USS Lionfish, USS Joseph P. Kennedy Jr. |
| `charlestown-navy-yard` | USS Constitution, USS Cassin Young |
| `patriots-point` | USS Yorktown, USS Laffey |
| `uss-alabama-battleship-memorial-park` | USS Alabama, USS Drum |
| `intrepid-museum` | USS Intrepid, USS Growler |
| `portsmouth-historic-dockyard` | HMS Victory, HMS Warrior, HMS M.33, Mary Rose |
| `historic-dockyard-chatham` | HMS Cavalier, HMS Ocelot, HMS Gannet |
| `maritiman` | HSwMS Småland, HSwMS Nordkaparen |
| `museum-ships-holmen` | HDMS Peder Skram, HDMS Sælen, HDMS Sehested |
| `australian-national-maritime-museum` | HMAS Vampire, HMAS Onslow |
| `espaco-cultural-da-marinha` | Brazilian submarine Riachuelo (S-22), Navio-Museu Bauru |
| `clandestine-immigration-naval-museum` | INS Gal, INS Mivtach |
| `dutch-navy-museum` | HNLMS Abraham Crijnssen, HNLMS Tonijn, HNLMS Schorpioen |
| `independence-seaport-museum` | USS Olympia, USS Becuna |
| `cacilhas-naval-museum-centre` | NRP Barracuda, Fragata D. Fernando II e Glória |
| `izmit-museum-ships` | TCG Gayret, TCG Hızırreis |

No duplicate Ship slugs occur in the manifest. The existing site keys are reused rather than creating second POIs for Portsmouth, Maritiman, or Battleship Cove. USS Laffey demonstrates why access is not inherited from a shared site: Patriots Point may be open while Laffey is closed for maintenance.

Before implementation, duplicate detection should compare normalized slug, official name, alternate name, hull/pennant number, coordinates within a conservative radius, and official domain. A same-name Ship and MuseumSite is not automatically a duplicate because they are separate entity types.

## Product and architecture assessment

### Prisma and seed source

The database already supports the Basic core. `MuseumSite` requires a unique slug, name, summary, country, and coordinates. `Ship` requires a unique slug, name, summary, enum type, and MuseumSite relationship; class and launch year are nullable.

The constraint is in `prisma/seed-data.ts`, not the schema: `SeedShip.className` and `SeedShip.launched` are mandatory. A future implementation should make them optional and map missing values to `null`. It must not invent a class or year. The ship type mapper currently recognizes only a handful of labels and should be expanded conservatively using existing enum values; `OTHER` plus a precise `typeLabel` covers uncommon vessel categories without a migration.

Tier is a research/approval state and does not require a database column. If the product later needs a visible “Basic” badge or tier filtering, that would be a separate product decision and potentially a schema/UI change; it is not required for this plan.

### Detail routes

Both detail pages omit empty optional sections. A Basic Ship can render name, type, country, summary, associated site, and verified status without fake history or specifications. A Basic MuseumSite can render identity, location, summary, map relationship, Ships present, official link, and supported status. The existing image fallback handles placeholders.

Because Basic pages have less visitor narrative, their summaries must be genuinely useful. The implementation gate should reject boilerplate or a summary that merely restates type and country.

### Search

`/api/search` already queries both Ships and MuseumSites and links directly to both routes. It searches names, exact alternate-name array values, hull number variants, class, visitor-facing type, location, and associated site. Basic records therefore need no search change. Future batch tests should cover diacritics (`Sælen`, `Błyskawica`), punctuation, hull-number normalization, and exact alternate-name behavior.

### Map and homepage discovery

`getMapSites()` returns one marker per MuseumSite and lists its Ships. This is exactly the required deduplication model. The homepage counts and Random Discovery query all records; Basic records will therefore be visible, which follows Discovery First but makes summary quality important. Random Discovery already falls back from `whyVisit` to `summary`.

The current map loads every site and ship association in one query and sends the full set to the client. The first 37-site/49-Ship implementation checkpoint is small and does not justify clustering, pagination, or spatial-query infrastructure. Continued discovery is uncapped, so reassess performance from measurements as approved waves grow rather than treating 49 Ships as a permanent ceiling.

### Images and attribution

Use the existing SVG fallbacks for Basic records. Do not create attribution-manifest entries for placeholders and do not reuse unrelated curated assets. Image research can follow Wave A and Wave B as separate license-audited work. Curated images remain part of promotion from Basic to Enriched.

## Recommended implementation workflow

### Batch 0 — approve policy and prepare pipeline

1. Approve the Basic public-content tier and amend the content standard before inserting records.
2. Make nullable seed facts nullable in TypeScript and expand type mapping tests.
3. Freeze canonical slugs and site keys after duplicate review.
4. Complete coordinate QA for only the next batch.
5. Add an insert-capable controlled updater separate from the demo/full seed.

### Research and editorial batching

Split each wave into batches of roughly 6–10 Ships grouped by shared site and source language. Generate worksheets from the inventory, but require human exception review for:

- a missing or non-official identity/location source;
- a non-`UNKNOWN` status without dated official evidence;
- conflicting names, types, hull numbers, or physical locations;
- translated claims whose meaning is uncertain;
- accessibility claims, closure/reopening dates, or onboard-access promises;
- a proposed relationship or field the current model cannot express.

Ordinary verified identity and location fields can use structured extraction and validation. Editorial summaries remain original and reviewed; source text is not copied.

### Controlled insertion design

The existing `update-catalog-step-8-3-1.ts` is update-only and assumes targets exist. Expansion should use a separate named batch mechanism with these properties:

1. Verify the exact Supabase project and explicit authorized batch.
2. Snapshot target slugs plus full catalog/community fingerprints in `.local/catalog-snapshots/`.
3. Preflight that intended new slugs and IDs do not exist, shared sites either match the canonical existing site or are part of the same approved insertion, and all Ship relationships resolve.
4. Insert MuseumSites first and Ships second in one transaction. Never run the full development seed because it also upserts demo profiles, tags, and community posts.
5. On repetition, perform zero writes when canonical values match. If an existing row differs, stop for review instead of silently overwriting it.
6. Read back all fields, relationships, coordinates, counts, and protected fingerprints.

### Automated acceptance per batch

- Static manifest/schema tests: unique slugs and IDs, no duplicate normalized identity/hull combination, valid URLs, coordinate bounds, known site key, allowed enum mapping, and placeholder path existence.
- Database isolation tests: exact target counts, unchanged out-of-scope catalog digest, unchanged community digest, preserved existing IDs/relationships, and zero-write second run.
- Route tests: every new `/ships/<slug>` and `/sites/<slug>` returns the expected entity and no placeholder route is missing.
- Search tests: canonical name, hull number, diacritics/ASCII alias where approved, site name, and shared-site results.
- Map tests: marker count equals distinct MuseumSites, each marker lists the expected Ships, and no per-Ship duplicate marker appears.
- Rendering checks: optional sections do not render empty headings; `UNKNOWN` is not presented as a closure; placeholder images load; long translated names do not break cards.

## Risks and open decisions

### Decisions resolved for Phase 2A

1. **Basic public records are approved.** They must meet `docs/CONTENT_STANDARDS.md` and pass controlled batch gates.
2. **The 49-Ship/37-site checkpoint is sequencing only.** It is neither an automatic import list nor a worldwide ceiling.
3. **ASCII search compatibility is required.** Query variants cover the approved Småland, Błyskawica, and Sælen cases while display names remain Unicode.
4. **Placeholder visibility is approved for Basic records.** It is a technical fallback and does not promote the record to Enriched.
5. **U.S. Brig Niagara is excluded.** Its research remains preserved, and Erie Maritime Museum must not be created solely on its behalf.

Country naming conventions for Taiwan/Republic of China and historically changing nations still require a batch-level editorial decision before affected records are implemented.

### Non-blocking technical risks

- Search and map should handle the recommended scale, but query/render timing should be recorded during batch acceptance.
- Current Seed uses hand-authored string IDs only as source fixtures while Prisma creates cuid IDs in the full seed; the expansion updater needs one explicit ID policy and collision tests.
- A source URL being reachable does not guarantee permanent stability. Store exact URLs and research dates, and schedule status/source review.
- Local-language sources and names require Unicode-preserving tests end to end.

### Deferred scope

- Ratings, rankings, visited/check-in tracking, AI translation, user collections, or social gamification.
- Per-Ship map markers, map clustering without a measured need, full-text search infrastructure, CMS adoption, schema redesign, or new dependencies.
- Curated imagery before asset-level licensing review.
- Automated scraping that publishes facts without an editorial exception gate.

## Readiness conclusion

Phase 1 scope clarification and the Phase 2A product decisions are incorporated. Local infrastructure preparation is authorized, but no production record or Supabase write is authorized. The recommended next content task is research plus coordinate/source QA for the 11-Ship shared-site batch in `phase-2a-first-batch.md`, followed by a separately approved controlled insertion. Worldwide discovery may continue independently and has no arbitrary numerical ceiling.
