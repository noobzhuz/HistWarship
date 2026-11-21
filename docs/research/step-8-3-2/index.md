# Step 8.3.2 — UK content research index

- Research date: 2026-11-20
- State: Editorially approved; required refinements applied; seed implementation pending review
- Scope: Two existing Ships and two existing MuseumSites only

## Method

This package applies `docs/CONTENT_STANDARDS.md` and follows the Step 8.3.1 worksheet format. Durable historical copy is separated from time-sensitive visitor status. Current operating and access findings use official museum sources checked on the research date. Historical facts use Imperial War Museums (IWM), Royal Navy Museums, the Royal Navy, and National Historic Ships UK; Wikipedia is retained only as a supplementary reader link.

All proposed copy is original editorial text. It avoids copied museum descriptions, ticket prices, daily hours, guarantees about particular compartments, and unsupported superlatives. A dated `OPEN` finding means that an official source offered public admission on the research date; it does not guarantee that every route or attraction will be available on a future visit.

## Record summary

| Entity | Worksheet | Current status finding | Principal official coverage | Main review issue |
| --- | --- | --- | --- | --- |
| HMS Belfast | [hms-belfast.md](hms-belfast.md) | `OPEN`, verified 2026-11-20 | IWM ticket portal, factsheet, visitor map, and tour pages; National Historic Ships UK | Current access varies by route and date; the main IWM visitor/access pages returned HTTP 403 to the research tool. |
| HMS Victory | [hms-victory.md](hms-victory.md) | `OPEN` during conservation, verified 2026-11-20 | Portsmouth Historic Dockyard and Royal Navy Museums; Royal Navy | Record ongoing commission without a conventional decommissioning date; distinguish conservation from closure. |
| HMS Belfast MuseumSite | [hms-belfast-site.md](hms-belfast-site.md) | `OPEN`, verified 2026-11-20 | IWM ticket portal, visitor map, tour pages, and official address material | Site and Ship refer to the same physical attraction; logistics and accessibility belong primarily on the site record. |
| Portsmouth Historic Dockyard | [portsmouth-historic-dockyard.md](portsmouth-historic-dockyard.md) | `OPEN`, verified 2026-11-20 | Official opening, ticket, accessibility, and travel pages | It is a multi-attraction destination; ticket coverage and attraction availability vary. |

## Cross-record conclusions

- IWM's official ticket portal offers HMS Belfast general-admission dates through 31 March 2027. This supports dated `OPEN` findings for both the Ship and MuseumSite records.
- HMS Belfast is physically demanding in places. Official material documents ladders and overhead or floor-level hazards; current guided-tour pages show that some routes require vertical ladders, while another current route is designed on one level. The records must not reduce this to either “fully accessible” or “inaccessible.”
- Portsmouth Historic Dockyard's official HMS Victory page states that the ship remains open during the conservation programme. It also states that scaffolding is present and that sections of some decks may close or have restricted views.
- Royal Navy Museums and Royal Navy sources confirm that HMS Victory remains a commissioned Royal Navy ship. No `decommissionedYear` should be assigned.
- Portsmouth Historic Dockyard sells materially different ticket products, including a one-attraction day ticket and multi-attraction tickets. Site copy must not imply that every ticket includes every attraction.
- Site-level address, ticket, transport, and accessibility guidance is not duplicated in full on the Ship records. Ship `visitorNotes` point to the associated MuseumSite for current planning details.
- No defensible general visit duration was found for HMS Belfast or the entire Portsmouth Historic Dockyard. HMS Victory's official page suggests 60–90 minutes for that attraction, but the Ship schema has no visit-duration field and the value should not be misapplied to the whole site.
- Existing coordinates were not reverified because coordinate QA is outside this phase. Image selection and licensing are also deferred; all four current placeholders remain non-launch-ready.

## Status freshness

All non-`UNKNOWN` findings were checked on 2026-11-20. Recheck them within 30 days before public launch and sooner if an official notice reports a material change. The proposed `statusSourceUrl` values point to official current admission or operating pages. They do not represent live guarantees.

## Source-access limitations

The research tool received HTTP 403 responses from IWM's main HMS Belfast visitor, access, travel, and history pages. Their exact URLs are recorded in the Belfast worksheets. Current status is therefore based on IWM's accessible official ticket portal, while accessibility and visitor-route findings are based on current official ticket/tour pages and IWM-hosted documents. No claim inferred solely from an inaccessible page is proposed for seed data.

## Implementation notes identified, not implemented

- Existing seed types already support the proposed Ship and MuseumSite fields, including `sourceNotes` and `statusUpdatedAt`; no schema change is indicated.
- A future seed implementation should add a UK review-date constant at noon UTC, following the established date-handling pattern, to avoid a displayed calendar-date shift.
- HMS Victory should use `RESTORATION` for preservation state while keeping visitor status separately `OPEN`.
- Keep existing slugs, identities, associations, coordinates, and placeholder images until separately approved work changes them.

## Package approval checklist

- [x] All four requested existing records have worksheets.
- [x] Important claims have compact source-to-claim mappings.
- [x] Current status claims use official sources and a review date.
- [x] Durable history is separated from current visitor information.
- [x] Proposed descriptions are original and visitor-oriented.
- [x] Access and conservation wording is cautious.
- [x] Unsupported fields remain empty or `UNKNOWN` where appropriate.
- [x] No new catalog entities or relationships are proposed.
- [x] No seed, database, schema, image, coordinate, dependency, or application changes were made.
- [x] Editorial and product review completed.
- [x] Seed implementation approved.
