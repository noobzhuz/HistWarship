# Step 8.3.3 — Japan, Russia, and Sweden content research index

- Research date: 2026-11-20
- State: Research, streamlined editorial review, Seed implementation, and controlled database verification complete
- Scope: Three existing Ships and three existing MuseumSites only

## Method

This package applies `docs/CONTENT_STANDARDS.md` and follows the approved Step 8.3.1 and Step 8.3.2 worksheet structure. Durable historical copy is separated from time-sensitive visitor status. Japanese, Russian, and Swedish official material was read in the source language where needed; the proposed English text is original editorial copy rather than translated promotional wording.

A dated status is a research finding, not a live guarantee. `OPEN` means an official source supported ordinary public admission on 2026-11-20. `TEMPORARILY_CLOSED` means an official source stated that regular public visits were closed on that date. Current routes, construction effects, and special bookings remain subject to the operator's guidance.

## Record classification

| Entity | Worksheet | Classification | Current status finding | Principal official coverage |
| --- | --- | --- | --- | --- |
| Mikasa | [mikasa.md](mikasa.md) | **Ready** | `OPEN`, checked 2026-11-20 | Mikasa Preservation Society history, specifications, visitor guide, and FAQ |
| Mikasa Park | [mikasa-park.md](mikasa-park.md) | **Ready** | `OPEN` with construction restrictions, checked 2026-11-20 | Yokosuka City park and renewal pages; Mikasa Preservation Society |
| Aurora | [aurora.md](aurora.md) | **Needs Review — resolved** | `OPEN`, checked 2026-11-20 | Central Naval Museum history, milestones, structure, exhibition, and visitor rules |
| Aurora Museum Ship | [aurora-museum-ship.md](aurora-museum-ship.md) | **Ready** | `OPEN`, checked 2026-11-20 | Central Naval Museum branch, current exhibition, and visitor-rules pages |
| HSwMS Småland | [hswms-smaland.md](hswms-smaland.md) | **Ready** | `TEMPORARILY_CLOSED` for regular visits; reopening announced for 2027-03-26 | Maritiman vessel, seasonal programme, and closure pages; Swedish military-heritage material |
| Maritiman | [maritiman.md](maritiman.md) | **Ready** | `TEMPORARILY_CLOSED` for regular visits; reopening announced for 2027-03-26 | Maritiman fleet, visitor-planning, accessibility, hours, and closure pages |

## Exception Review Summary

Only one item requires a content decision before implementation:

- **Aurora class/type terminology:** the current catalog uses `Pallada class`, the common English-language class name. The Central Naval Museum describes Aurora in Russian as the last first-rank cruiser of the `Diana type`, listing Pallada, Diana, and Aurora. Both conventions refer to the same three-ship group. Recommendation: retain `Pallada class` for English catalog continuity, keep `Protected cruiser` as the vessel type, and explain the official museum's `Diana type` terminology in `sourceNotes`. No schema change is required.

Resolution: streamlined editorial review approved that recommendation. The implemented Seed retains `Pallada class` and records the official museum's `Diana type` terminology in `sourceNotes`.

The following consequential matters are resolved by current official evidence and do not need a product decision:

- **Mikasa Park construction:** Yokosuka City continues to publish park hours while warning that renewal work causes partial restrictions and a changed entrance route. Seed `OPEN` with a dated construction caveat; do not imply that every park area is available.
- **Aurora and 1917:** official sources support Aurora's participation in the 1917 revolutionary events, but the familiar claim that one blank shot directly signaled or caused the storming of the Winter Palace is historically contentious. Proposed copy omits that causal claim and describes Aurora as a later symbol of the events.
- **Maritiman seasonal closure:** the museum states that regular visits have ended for the 2026 season and will resume on Good Friday, 26 March 2027. Private groups and events may still be bookable; that does not make the public catalog status `OPEN`.
- **Accessibility:** official guidance supports precise limitations for all three attractions. None is generalized as simply “accessible” or “inaccessible.” Unknown details remain unset.
- **No missing essential field blocks the batch.** No schema, rendering, relationship, coordinate, or data-model change is indicated.

## Cross-record conclusions

- Mikasa's official record supplies exact construction dates and specifications: laid down 24 January 1899, launched 8 November 1900, and commissioned 1 March 1902. The narrative can safely center her service as Admiral Tōgō's flagship at Tsushima without relying on unsupported superlatives.
- Mikasa's official FAQ documents a ramp to the middle deck and stairs to higher levels. The page names some spaces, but proposed durable copy avoids promising that any particular room or route will be available on a future visit.
- Yokosuka City's latest renewal update, dated 19 November 2026, says construction may restrict parts of Mikasa Park and that the entrance route changed in November. The city still lists opening hours, supporting cautious `OPEN` status.
- The Central Naval Museum supports Aurora's launch in 1900, entry into the Baltic Fleet in 1903, participation at Tsushima, First World War service, 1917 events, the defense of Leningrad, and museum preservation. Proposed text does not turn the contested blank-shot story into a causal historical fact.
- Aurora's current rules admit wheelchair users only with a companion and only on the upper deck; the branch has no visitor toilet. These are current operational facts and belong primarily on the MuseumSite record.
- Maritiman describes Småland as a Halland-class destroyer built in Gothenburg in 1952, handed to the Swedish Navy in 1956, and retired in 1979. The proposed technical facts use the museum's figures and do not repeat its promotional superlatives.
- Maritiman's fleet page currently lists ten vessels. The site copy presents a mixed floating collection rather than treating Småland as the only attraction.

## Status freshness

All status findings were checked on 2026-11-20. Recheck within 30 days before public launch and sooner after an official operational notice. A future seed implementation should use a noon-UTC review-date constant so the displayed calendar date does not shift in supported time zones.

For Maritiman and Småland, a future update should store both `expectedReopenDate: 2027-03-26` and cautious text explaining that this is the announced reopening for regular visits. The date should be reverified shortly before implementation if approval is delayed.

## Source limitations

- The Mikasa Preservation Society's English historical prose is less extensive than its Japanese pages, but its English specifications give the key dates and values used here. Japanese FAQ and history material was used for visitor/access and preservation context.
- The Central Naval Museum provides both English and Russian pages, but the current detailed visitor rules are more complete in Russian. Translated findings are limited to explicit operational statements.
- Maritiman's English vessel page still contains a stale reference to a temporary exhibition ending in 2020. That passage is excluded. Current status comes from the museum's current home, seasonal-hours, and closure notices.
- Wikipedia URLs are proposed only as supplementary reader links. No consequential claim depends solely on Wikipedia.
- Coordinates and image licensing were outside scope and were not reverified.

## Implementation notes identified, not implemented

- Existing Ship and MuseumSite seed types support every proposed field, including `sourceNotes`, `statusUpdatedAt`, `expectedReopenText`, and `expectedReopenDate`.
- The controlled catalog updater and seed-content test pattern can be extended to these six existing slugs without functional changes.
- Preserve all current IDs, slugs, associations, coordinates, and placeholder image paths.
- No catalog expansion, schema migration, dependency, or rendering change is required.

## Package checklist

- [x] Six requested existing records have worksheets.
- [x] Each important claim maps to a real source.
- [x] Current status and durable history are separated.
- [x] Source-language facts were translated conservatively.
- [x] Proposed English copy is original and visitor-oriented.
- [x] Access claims are cautious and source-qualified.
- [x] Unknown or unsupported values remain unset.
- [x] Exception review is limited to material decisions.
- [x] The research phase itself made no seed, database, schema, application, dependency, image, or coordinate changes.
- [x] Streamlined editorial review completed.
- [x] Approved Seed implementation completed.
- [x] Controlled Supabase update and persisted-data verification completed.
