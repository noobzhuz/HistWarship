# Record research: USS Massachusetts (BB-59)

## Record control

- Entity type: Ship
- Canonical slug: `uss-massachusetts`
- Associated MuseumSite: Battleship Cove
- Initial and last review date: 2026-11-19
- Research state: Approved for seed implementation

## Existing content assessment

This is the strongest of the three existing Battleship Cove ship records. Identity, relationship, major dates, preservation status, and basic narratives are present. The status source points to a non-current `/visit` path instead of the exact current hours page, `statusUpdatedAt` is absent, some wording broadly promises exploration of preserved spaces, and source attribution is not supported by the current Ship seed type. The hero image remains a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Identity | USS Massachusetts (BB-59), South Dakota-class battleship | High | S1, S2 |
| F2 | Construction dates | Laid down 1939-07-20; launched 1941-09-23; commissioned 1942-05-12 | High | S2 |
| F3 | Atlantic service | Participated in Operation Torch and engaged French forces off Casablanca in November 1942 | High | S2 |
| F4 | Pacific service | Served in multiple Pacific operations from 1943 through the end of the war | High | S2 |
| F5 | Final Navy disposition | Decommissioned 1947-03-27; struck 1962-06-01; transferred for preservation in 1965 | High | S2 |
| F6 | Awards | Earned 11 battle stars for Second World War service | High | S2 |
| F7 | Selected as-built facts | 35,000 tons standard displacement; 680 ft 10 in long; 27 knots; nine 16-inch/45 guns; complement 1,793 | High | S2 |
| F8 | Current visitor evidence | Official current page lists ship operating hours and provides a USS Massachusetts self-guided tour map | High, time-sensitive | S3 |
| F9 | Current site hazards | Official safety guidance warns of steep ladders, narrow passageways, small doors, and deck obstructions across the historic ships | High, time-sensitive | S4 |
| F10 | Heritage status | USS Massachusetts is listed as a National Historic Landmark | High | S5 |

## Proposed original English copy

**Summary**
A South Dakota-class battleship preserved at Battleship Cove after combat service in both the Atlantic and Pacific during the Second World War.

**Overview**
USS Massachusetts combines the scale of a fast battleship with a service history spanning the North African landings and major Pacific operations. Her nine 16-inch guns, armored hull, and large crew make the demands of operating a capital ship tangible.

Preserved in Fall River since 1965, she is the central vessel in a museum collection that also includes a destroyer and a submarine.

**Why Visit**
The visit conveys the size and density of a Second World War battleship in a way plans and photographs cannot. Seeing Massachusetts beside smaller vessels at Battleship Cove also makes the different roles, living conditions, and proportions of a battleship, destroyer, and submarine easier to compare.

**History**
Commissioned in 1942, USS Massachusetts first saw combat during Operation Torch off Casablanca. She then transferred to the Pacific, supporting carrier and amphibious operations through the end of the war and earning 11 battle stars. Decommissioned in 1947, she remained in reserve until being removed from the naval register in 1962 and transferred to Massachusetts for preservation in 1965.

**Technical information selected**

- Hull number: BB-59
- Class: South Dakota class
- Standard displacement: 35,000 tons
- Length: 680 ft 10 in
- Maximum speed: 27 knots
- Main battery: nine 16-inch/45 guns in three triple turrets

**Visitor notes**
Battleship Cove currently includes Massachusetts on its self-guided ship route. Historic warships can involve steep ladders, narrow passageways, small doors, and deck obstructions; check the museum's current tour map, safety guidance, and operating information before traveling.

**Proposed field values**

- `hullNumber`: `BB-59`
- `commissionedYear`: `1942`
- `decommissionedYear`: `1947`
- `preservationStatus`: `PRESERVED`
- `openStatus`: `OPEN`
- `statusNote`: `Operating schedules and the visitor route can change. Check Battleship Cove's current hours, tour map, and safety guidance before traveling.`
- `statusSourceUrl`: `https://www.battleshipcove.org/hours-and-admission`
- `statusUpdatedAt`: `2026-11-19` (requires the already-identified seed-pipeline support)
- `officialWebsite`: `https://www.battleshipcove.org/uss-massachusetts-bb59`
- `wikipediaUrl`: `https://en.wikipedia.org/wiki/USS_Massachusetts_(BB-59)` (supplemental only)
- Proposed `sourceNotes`: `Service history and specifications are based on the Naval History and Heritage Command. Visitor information was checked against Battleship Cove on 2026-11-19. Editorial summary by Warship Explorer; confirm current access with the museum before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, verified 2026-11-19. S3 publishes operating hours covering the research date, specifies last admission onto the ships, and provides a ship-specific USS Massachusetts tour map. This is direct vessel-level evidence, stronger than inferring access from the museum's general status. Recheck within 30 days before launch.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Current public visitation | S3 | Use dated `OPEN`; do not make it part of the durable summary. |
| Atlantic and Pacific combat history | S2, S1 | Include at visitor-summary level. |
| 11 battle stars | S2 | Include in history, not as promotional copy. |
| First/last U.S. 16-inch-shot claims | S1, S2 | Omit from proposed copy because the official records use qualifying context and the claim is not necessary. |
| Shipboard physical constraints | S4 | Use general site safety wording; do not claim every route has every obstacle. |
| Technical values | S2 | Use selected as-built scalar facts. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Specific compartments currently open | A current tour map is linked, but routes can change. | Do not promise access to a particular interior or turret in durable copy. |
| Ship-specific accessibility | The official safety page identifies physical constraints but is not a comprehensive accessibility statement. | Do not label the vessel accessible or inaccessible; keep detailed guidance at site level and advise contact. |
| Ship-specific duration | No official recommendation found. | Leave empty/not applicable. |
| Exact wartime complement | NHHC gives 1,793, but complement could vary over time. | Omit from selected UI facts or label “official as-built reference.” |
| Hero image/license | Not researched in this phase. | Keep image-pending; placeholder is not launch-ready. |
| Expected reopening | No closure or reopening announcement found. | Leave empty. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Battleship Cove, USS Massachusetts | 1 | https://www.battleshipcove.org/uss-massachusetts-bb59 | Museum context and service overview |
| S2 | U.S. Naval History and Heritage Command, DANFS: Massachusetts V | 2 | https://www.history.navy.mil/research/histories/ship-histories/danfs/m/massachusetts-v.html | Dates, service, disposition, awards, specifications |
| S3 | Battleship Cove, Hours and Admission | 1 | https://www.battleshipcove.org/hours-and-admission | Current ship hours, last admission, ship-specific tour map |
| S4 | Battleship Cove, Safety | 1 | https://www.battleshipcove.org/safety | Current general shipboard safety and mobility constraints |
| S5 | National Park Service, NHLs by state | 3 | https://www.nps.gov/subjects/nationalhistoriclandmarks/list-of-nhls-by-state.htm | National Historic Landmark listing |
| S6 | Wikipedia, USS Massachusetts (BB-59) | 4, supplemental | https://en.wikipedia.org/wiki/USS_Massachusetts_(BB-59) | Supplemental reader link only |

All sources were checked on 2026-11-19.

## Outstanding questions requiring review

- Approve removing the current unbounded “visitors can explore” and “preserved battleship spaces” phrasing.
- Decide whether complement should appear in `technicalInfo`; the proposed essential set does not require it.
- Confirm seed support for Ship `sourceNotes` and `statusUpdatedAt` before implementation.

## Approval checklist

- [x] Identity, relationship, dates, status, and principal service verified.
- [x] Important claims map to official or institutional sources.
- [x] Proposed copy is original and visitor-oriented.
- [x] Current status has vessel-specific official evidence.
- [x] Site logistics are not duplicated beyond concise ship-specific guidance.
- [x] Unknown accessibility is not presented as a confirmed negative.
- [x] Editorial wording approved.
- [ ] Image and attribution approved in the later imagery phase.
- [x] Seed implementation approved.
