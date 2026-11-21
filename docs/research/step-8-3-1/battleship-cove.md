# Record research: Battleship Cove

## Record control

- Entity type: MuseumSite
- Canonical slug: `battleship-cove`
- Associated Ships in the launch catalog: USS Massachusetts, USS Lionfish, USS Joseph P. Kennedy Jr.
- Initial and last review date: 2026-11-19
- Research state: Approved for seed implementation; explicit duration clearing required

## Existing content assessment

The current record already has useful summary, description, address, visitor and accessibility notes, links, source notes, and `OPEN` status. Its three launch-catalog ship associations are correct. However, the status URL uses a non-current `/visit` path, no status review date is stored, the 180-minute duration lacks an official or documented editorial basis, and the source notes still describe the content as a development/demo summary. The hero image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Official identity | Battleship Cove | High | S1, S2 |
| F2 | Visitor address | 5 Water St, Fall River, MA 02721 | High, current | S3 |
| F3 | Launch-catalog associations | Official fleet information lists USS Massachusetts, USS Joseph P. Kennedy Jr., and USS Lionfish | High | S2 |
| F4 | Broader collection | Official fleet information also identifies PT boats and other craft | High | S2 |
| F5 | Current visitor operation | Official page publishes 2026–2027 hours for the ships and a last-admission rule | High, time-sensitive | S1 |
| F6 | Ship tour coverage | Official page provides a USS Massachusetts self-guided map and a combined USS Joseph P. Kennedy Jr./USS Lionfish map | High, time-sensitive | S1 |
| F7 | General physical conditions | Official safety guidance warns of steep ladders, narrow passageways, small doors, deck obstructions, wet decks, and trip hazards; some areas have been made more visitor-friendly | High, time-sensitive | S4 |
| F8 | Parking | Official directions identify adjacent parking at the DCR Fall River Heritage State Park lot and accessible parking | High, current | S3 |
| F9 | Heritage context | The three cataloged ships appear in the National Park Service's Massachusetts National Historic Landmark listings | High | S5 |
| F10 | Preservation history | The official museum says it has preserved historic naval vessels since 1965 | High | S2 |

## Proposed original English copy

**Summary**
A Fall River waterfront museum where visitors can compare a preserved battleship, destroyer, submarine, and smaller naval craft in one collection.

**Description**
Battleship Cove presents several kinds of twentieth-century naval vessel side by side. USS Massachusetts anchors the collection, joined by USS Joseph P. Kennedy Jr., USS Lionfish, PT boats, and other craft.

The varied fleet makes the site especially useful for understanding differences in vessel scale, crew environment, and mission rather than viewing one ship in isolation.

**Visitor information**
Exploring the historic ships can involve outdoor waterfront conditions, steep ladders, narrow passageways, small doors, and deck obstructions. Current routes, operating dates, and vessel access may change, so review the official hours, tour maps, and safety guidance before traveling. Parking information is available on the official directions page.

**Accessibility information**
The museum publishes accessible-parking information, while its ship-safety guidance notes steep ladders, narrow passageways, small doors, and other physical obstacles. This is not a complete vessel-by-vessel accessibility assessment; visitors with mobility or other access requirements should contact Battleship Cove for current guidance before visiting.

**Proposed field values**

- `address`: `5 Water Street, Fall River, MA 02721, United States`
- `visitDurationMinutes`: explicitly seed `null` so an approved development reseed clears the persisted unsupported `180`; do not merely omit the field
- `openStatus`: `OPEN`
- `statusNote`: `Operating dates and vessel routes can vary. Check Battleship Cove's official hours, tour maps, and safety guidance before traveling.`
- `statusSourceUrl`: `https://www.battleshipcove.org/hours-and-admission`
- `statusUpdatedAt`: `2026-11-19` (requires the already-identified seed-pipeline support)
- `officialWebsite`: `https://www.battleshipcove.org/`
- `wikipediaUrl`: `https://en.wikipedia.org/wiki/Battleship_Cove` (supplemental only)
- Proposed `sourceNotes`: `Collection, visitor, safety, and address information were checked against Battleship Cove's official site on 2026-11-19. National Historic Landmark listings were checked against the National Park Service. Editorial summary by Warship Explorer; verify current access with the museum before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, verified 2026-11-19. S1 publishes fall operating hours covering the research date, states that last admission onto the ships occurs before closing, and links tour maps for all three associated launch ships. This supports the site status and provides separate vessel-level evidence. Recheck within 30 days before launch.

The evidence does not guarantee that every vessel, deck, or compartment will be open at all times. Proposed copy retains that distinction.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Current public operation | S1 | Use dated `OPEN` with exact status URL. |
| All three launch-catalog ships included in visitor routes | S1, S2 | Maintain existing relationships and use vessel-specific dated statuses. |
| Collection composition | S2 | Describe by vessel type and named launch Ships; do not add new catalog records. |
| Shipboard physical constraints | S4 | Use as practical planning guidance, not as proof of total inaccessibility. |
| Accessible parking | S3 | Include only at site level. |
| 180-minute duration | No supporting official source found | Remove/leave empty unless the product approves an editorial estimate with a documented basis. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Visit duration | No official duration recommendation was found on the checked visitor pages. | Seed an explicit `null` so upsert updates clear the old 180-minute value; do not present it as verified. |
| Comprehensive accessibility by ship | Official safety information establishes obstacles, not a complete access matrix. | Use nuanced site note and recommend direct contact. |
| Specific spaces open today | Tour maps exist, but route availability can change. | Do not promise named spaces in durable copy. |
| Coordinates | Existing coordinates were not verified against an authoritative coordinate source. | Perform separate map QA before implementation. |
| Region | Massachusetts is embedded in the current city value; seed pipeline does not carry the existing schema's region field. | Normalize only if later approved. |
| Hero image/license | Not researched in this phase. | Keep image-pending; placeholder is not launch-ready. |
| Expected reopening | Not applicable; no closure announcement found. | Leave empty. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Battleship Cove, Hours and Admission | 1 | https://www.battleshipcove.org/hours-and-admission | Current ship schedule, last admission, tour-map coverage |
| S2 | Battleship Cove, Ships and Craft | 1 | https://www.battleshipcove.org/ships-and-craft | Collection and ship associations |
| S3 | Battleship Cove, Directions and Parking | 1 | https://www.battleshipcove.org/directions-and-parking | Address, parking, accessible parking |
| S4 | Battleship Cove, Safety | 1 | https://www.battleshipcove.org/safety | Shipboard physical conditions and safety guidance |
| S5 | National Park Service, National Historic Landmarks by state | 3 | https://www.nps.gov/subjects/nationalhistoriclandmarks/list-of-nhls-by-state.htm | Heritage-status cross-check |
| S6 | Wikipedia, Battleship Cove | 4, supplemental | https://en.wikipedia.org/wiki/Battleship_Cove | Supplemental reader link only |

All sources were checked on 2026-11-19.

## Outstanding questions requiring review

- Leaving `visitDurationMinutes` unset in the product is approved; the seed implementation must pass `null` through the update mapping to clear an old persisted value.
- Approve the proposed accessibility wording as a careful combination of confirmed obstacles and unconfirmed vessel-specific access.
- Complete a separate coordinate/map-marker QA check.
- Confirm seed support for MuseumSite `statusUpdatedAt` before implementation.

## Approval checklist

- [x] Identity, address, relationships, collection, and visitor source verified.
- [x] Current `OPEN` status has official evidence and a review date.
- [x] All three ship associations are confirmed without expanding the catalog.
- [x] Proposed copy is original and visitor-oriented.
- [x] Accessibility wording distinguishes known obstacles from unknown complete access.
- [x] Unsupported duration is explicitly flagged.
- [ ] Coordinates receive map QA.
- [x] Editorial wording approved.
- [ ] Image and attribution approved in the later imagery phase.
- [x] Seed implementation approved.
