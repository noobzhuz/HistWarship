# Step 8.3.1 — U.S. content research index

- Research date: 2026-11-19
- State: Editorially approved; required refinements applied; seed implementation pending review
- Scope: Four existing Ships and two existing MuseumSites only

## Method

This package applies `docs/CONTENT_STANDARDS.md`. Current visitor information comes from official museum pages checked on the research date. Historical and technical facts are based primarily on official museum pages and the U.S. Naval History and Heritage Command (NHHC). National Park Service (NPS) records provide supplementary heritage evidence. Wikipedia links are retained only as convenient supplemental references and are not used to establish current operations.

All proposed copy is original editorial text. It deliberately omits copied hours, prices, unsupported access promises, and marketing superlatives. A dated `OPEN` finding is not a guarantee that every space will be available on a future visit.

## Record summary

| Entity | Worksheet | Current status finding | Principal official coverage | Main review issue |
| --- | --- | --- | --- | --- |
| USS Salem | [uss-salem.md](uss-salem.md) | `OPEN` seasonally; verified 2026-11-19 | USNSM visitor and exhibit pages; NHHC DANFS | Seed pipeline cannot yet store Ship source notes or status review date. |
| USS Massachusetts (BB-59) | [uss-massachusetts.md](uss-massachusetts.md) | `OPEN` on 2026-11-19 | Battleship Cove hours/tour maps and ship page; NHHC DANFS | Replace broad interior-access wording with evidence-bounded visitor copy. |
| USS Lionfish (SS-298) | [uss-lionfish.md](uss-lionfish.md) | `OPEN` on 2026-11-19 | Battleship Cove hours/tour maps and ship page; NHHC DANFS | Move volatile “open to visitors” language out of the durable summary. |
| USS Joseph P. Kennedy Jr. (DD-850) | [uss-joseph-p-kennedy-jr.md](uss-joseph-p-kennedy-jr.md) | `OPEN` on 2026-11-19 | Battleship Cove hours/tour maps and ship page; NHHC DANFS | Label technical values as as-built where the FRAM refit changed configuration. |
| United States Naval Shipbuilding Museum | [united-states-naval-shipbuilding-museum.md](united-states-naval-shipbuilding-museum.md) | `OPEN` seasonally; verified 2026-11-19 | Official visitor, exhibits, and USS Salem pages | Accessibility and a defensible visit duration remain unconfirmed. |
| Battleship Cove | [battleship-cove.md](battleship-cove.md) | `OPEN` on 2026-11-19 | Official hours, fleet, directions, and safety pages | Existing 180-minute duration lacks an official or documented editorial basis. |

## Cross-record conclusions

- Battleship Cove's official hours page currently lists operating hours for “the Ships,” a last-admission rule for the ships, and downloadable self-guided maps for USS Massachusetts and the combined USS Joseph P. Kennedy Jr./USS Lionfish route. This supports dated `OPEN` findings for the site and those three ships.
- USS Lionfish's existing summary is supportable only as a time-sensitive claim on the research date. The proposed durable summary describes preservation and service; current access belongs in structured status fields.
- The United States Naval Shipbuilding Museum's current visitor page publishes a 2026 seasonal schedule, identifies USS Salem as the visitor destination, and offers self-guided and guided visits. This supports dated `OPEN` findings for the site and ship.
- Battleship Cove's official safety guidance confirms that ship visits may involve steep ladders, narrow passageways, small doors, and deck obstructions. It does not establish that every vessel or space is inaccessible. Proposed copy preserves that distinction.
- Site-level logistics are not repeated across each Battleship Cove ship. Ship `visitorNotes` direct visitors to the site for current schedules and route conditions.
- No official recommended visit duration was found for either museum. The existing Battleship Cove value of 180 minutes should not be carried forward without an approved editorial-estimate policy and documented basis.
- Current seed coordinates were not verified by an official coordinate source. Official street addresses are verified; coordinates should receive a separate map QA check before implementation.
- Image selection and license research are intentionally deferred. Every record remains image-pending and its current placeholder is not launch-ready.

## Status freshness

All non-`UNKNOWN` findings were checked on 2026-11-19. Under the content standard, recheck them within 30 days before public launch, and sooner if an official notice indicates a material change. The proposed `statusSourceUrl` values are exact official operating-information pages.

## Implementation dependencies identified, not implemented

- Add existing-schema `statusUpdatedAt` support to both seed mappings before implementing dated non-`UNKNOWN` statuses.
- Add existing-schema Ship `sourceNotes` support before implementing the proposed Ship attribution notes.
- Decide whether an editorial duration estimate is allowed; otherwise omit Battleship Cove's current 180-minute value.
- Complete separate image selection, rights review, attribution manifest, and visible-credit work.

## Package approval checklist

- [x] All six requested existing records have worksheets.
- [x] Important factual claims have compact source-to-claim mappings.
- [x] Current status claims use current official sources and review dates.
- [x] Proposed descriptions are original editorial copy.
- [x] Unsupported details are marked unknown or omitted.
- [x] No new catalog records are proposed.
- [x] Image collection is deferred.
- [x] Editorial and product review completed.
- [x] Seed implementation approved.
