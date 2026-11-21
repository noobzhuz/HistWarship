# Record research: USS Salem

## Record control

- Entity type: Ship
- Canonical slug: `uss-salem`
- Associated MuseumSite: United States Naval Shipbuilding Museum
- Initial and last review date: 2026-11-19
- Research state: Approved for seed implementation; required refinement applied

## Existing content assessment

The record has the correct identity, class, type, launch year, country, and site relationship. Its summary uses an unsupported broad superlative (“world's only preserved … heavy cruiser”) and the record otherwise lacks launch-essential narrative, status, visitor, technical, and source content. The hero image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Identity | USS Salem (CA-139), Des Moines-class heavy cruiser | High | S1, S4 |
| F2 | Construction dates | Laid down 1945-07-04; launched 1947-03-25; commissioned 1949-05-14 | High | S1, S4 |
| F3 | Service context | Served as Sixth Fleet flagship in the Mediterranean and later as Second Fleet flagship | High | S1, S4 |
| F4 | Humanitarian context | Supported relief after the 1953 Ionian Islands earthquake | High | S4 |
| F5 | Final Navy disposition | Decommissioned 1959-01-30; struck 1991-07-12; donated for museum use in 1994 | High | S4 |
| F6 | Survival claim | Salem is the sole surviving ship of the three-vessel Des Moines class | High | S4; S1 confirms the preserved vessel |
| F7 | Selected as-built facts | 717 ft long; 33 knots; nine 8-inch/55 guns; complement 1,738 | High | S4 |
| F8 | Current visitor offering | Official visitor information offers self-guided visits and guided tours subject to guide availability | High, time-sensitive | S2 |
| F9 | Visitor areas | The official ship exhibit page describes a route including bridge, combat information center, an 8-inch turret, an engine room, and below-deck working/living areas | Medium-high, time-sensitive | S3 |
| F10 | Current open status | Official 2026 season is scheduled through 2026-11-22, with public opening on listed days | High, time-sensitive | S2 |

## Proposed original English copy

**Summary**
The sole surviving Des Moines-class heavy cruiser, preserved at the Quincy shipyard where she was built after service as a U.S. fleet flagship.

**Overview**
USS Salem is a post-Second World War heavy cruiser built at Quincy's Fore River yard. Her large hull, rapid-firing 8-inch main battery, and command facilities reflect the final development of the U.S. Navy's gun-armed heavy cruiser.

Today the ship anchors the United States Naval Shipbuilding Museum, connecting Salem's naval career with the history of the industrial yard that constructed her.

**Why Visit**
Seeing Salem in person makes the scale and complexity of the last U.S. heavy-cruiser design easier to grasp. When included in the museum's current interpretation and available route, command, weapons, machinery, and crew areas connect the ship's systems to daily life aboard. Her location in the shipyard where she was built also gives the visit an unusually direct connection to naval construction.

**History**
Launched in 1947 and commissioned in 1949, USS Salem served principally with the Atlantic and Mediterranean fleets, including repeated duty as Sixth Fleet flagship. Her service included relief assistance after the 1953 Ionian Islands earthquake. She was decommissioned in 1959, removed from the naval register in 1991, and transferred to Quincy for preservation in 1994.

**Technical information selected**

- Hull number: CA-139
- Class: Des Moines class
- Length: 717 ft
- Maximum speed: 33 knots
- Main battery: nine 8-inch/55 guns in three triple turrets
- Complement: 1,738 (official as-built reference)

**Visitor notes**
The museum currently offers self-guided visits, with guided tours available by advance arrangement and guide availability. Interpreted areas and the available route can change, so confirm current schedules, access, and group arrangements on the official visitor page before traveling.

**Proposed field values**

- `hullNumber`: `CA-139`
- `commissionedYear`: `1949`
- `decommissionedYear`: `1959`
- `preservationStatus`: `PRESERVED`
- `openStatus`: `OPEN`
- `statusNote`: `The museum operates seasonally, and tour arrangements or accessible areas may change. Check the official visitor page before traveling.`
- `statusSourceUrl`: `https://www.uss-salem.org/visit/`
- `statusUpdatedAt`: `2026-11-19` (requires the already-identified seed-pipeline support)
- `officialWebsite`: `https://www.uss-salem.org/exhibits/uss-salem/`
- `wikipediaUrl`: `https://en.wikipedia.org/wiki/USS_Salem_(CA-139)` (supplemental only)
- Proposed `sourceNotes`: `Service history and specifications are based on the Naval History and Heritage Command. Visitor information was checked against the United States Naval Shipbuilding Museum on 2026-11-19. Editorial summary by Warship Explorer; confirm current access with the museum before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, verified 2026-11-19. S2 shows that the museum remains in its 2026 operating season through November 22, with public opening on the listed weekend days, and identifies USS Salem as the museum visit. It also distinguishes self-guided visits from guided tours. `OPEN` describes an operating visitor attraction, not that it is open every day or at the moment of reading. Recheck within 30 days before launch.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Sole surviving Des Moines-class cruiser | S4 plus S1 | Use the narrower class-based claim; avoid “world's only preserved heavy cruiser.” |
| Current public visitation | S2 | Use `OPEN` with review date and seasonal status note. |
| Specific interpreted spaces | S3 | Appropriate for Why Visit as a current route description; do not promise universal access. |
| Fleet-flagship and relief service | S4, S1 | Include concise visitor-level context. |
| Technical values | S4 | Use selected scalar facts, not a specification dump. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Ship-specific accessibility | No current official ship-accessibility guidance was located on S2 or S3. | Do not describe the ship as accessible or inaccessible; direct visitors to the museum. |
| Visit duration | No official recommendation found. | Leave empty. |
| Regular access to every listed space | S3 describes visitor areas, but routes can vary. | Use cautious “currently interprets” wording and retain status note. |
| Coordinates | Existing site coordinates were not verified from an authoritative coordinate record. | Separate map QA; do not change in this research phase. |
| Hero image/license | Not researched in this phase. | Keep image-pending; current placeholder is not launch-ready. |
| Expected reopening | Not applicable; no closure or reopening announcement found. | Leave empty. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | United States Naval Shipbuilding Museum, official home page | 1 | https://www.uss-salem.org/ | Identity, location, museum context, career overview |
| S2 | United States Naval Shipbuilding Museum, Plan Your Visit | 1 | https://www.uss-salem.org/visit/ | Current schedule, address, tour modes, transit |
| S3 | United States Naval Shipbuilding Museum, USS Salem exhibit | 1 | https://www.uss-salem.org/exhibits/uss-salem/ | Current interpreted visitor areas |
| S4 | U.S. Naval History and Heritage Command, DANFS: Salem III | 2 | https://www.history.navy.mil/research/histories/ship-histories/danfs/s/salem-iii.html | Dates, service, disposition, class survival, specifications |
| S5 | Wikipedia, USS Salem (CA-139) | 4, supplemental | https://en.wikipedia.org/wiki/USS_Salem_(CA-139) | Supplemental reader link only |

All sources were checked on 2026-11-19.

## Outstanding questions requiring review

- The narrow “sole surviving Des Moines-class heavy cruiser” wording is approved in place of the current broader superlative.
- References to interpreted visitor areas are approved only in the conditional wording above.
- Confirm the future seed-pipeline additions for Ship `sourceNotes` and `statusUpdatedAt` before implementation.

## Approval checklist

- [x] Identity, relationship, type, nation, and key dates verified.
- [x] Important claims map to official or institutional sources.
- [x] Proposed copy is original and visitor-oriented.
- [x] Status uses a current official source and research date.
- [x] Access wording is bounded by current official guidance.
- [x] Unknown accessibility and duration are not converted to negative claims.
- [x] Editorial wording approved.
- [ ] Image and attribution approved in the later imagery phase.
- [x] Seed implementation approved.
