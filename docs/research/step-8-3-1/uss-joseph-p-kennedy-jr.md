# Record research: USS Joseph P. Kennedy Jr. (DD-850)

## Record control

- Entity type: Ship
- Canonical slug: `uss-joseph-p-kennedy-jr`
- Associated MuseumSite: Battleship Cove
- Initial and last review date: 2026-11-19
- Research state: Approved for seed implementation; as-built context refinement applied

## Existing content assessment

The existing record has the correct identity, class, type, launch year, country, site relationship, and a minimal summary. It lacks hull number, key service dates, status evidence, visitor-oriented narratives, technical facts, links, and attribution. Its image is a placeholder. “Cold War and Korean War-era service” is directionally correct but misses the vessel's refit and space-program context.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Identity | USS Joseph P. Kennedy Jr. (DD-850), Gearing-class destroyer | High | S1, S2 |
| F2 | Construction dates | Laid down 1945-04-02; launched 1945-07-26; commissioned 1945-12-15 | High | S1, S2 |
| F3 | Korean War service | Served in Korean waters and earned two battle stars | High | S2 |
| F4 | Modernization | Received a Fleet Rehabilitation and Modernization (FRAM I) conversion in 1961–1962 | High | S1, S2 |
| F5 | Cuban Missile Crisis | Participated in the 1962 quarantine and stopped/inspected the freighter Marucla | High | S2 |
| F6 | Space-program service | Supported U.S. crewed spaceflight recovery operations; NPS specifically identifies Gemini 6 and 7 recovery participation | High | S3; S2 provides broader program context |
| F7 | Final disposition | Decommissioned and struck in 1973; acquired for preservation in 1974 | High | S1, S3 |
| F8 | Selected as-built facts | 390 ft 6 in long; 35 knots; complement 367; six 5-inch/38 guns as built | High | S2 |
| F9 | Current visitor evidence | Official current page lists operating hours for the ships and provides a combined USS Joseph P. Kennedy Jr./USS Lionfish self-guided tour map | High, time-sensitive | S4 |
| F10 | Present interpretation | The ship houses the Admiral Arleigh Burke National Destroyer Museum | High | S1 |
| F11 | Heritage status | USS Joseph P. Kennedy Jr. is listed as a National Historic Landmark | High | S5 |

## Proposed original English copy

**Summary**
A preserved Gearing-class destroyer whose service connected the Korean War, Cold War fleet modernization, the Cuban Missile Crisis, and U.S. spaceflight recovery operations.

**Overview**
USS Joseph P. Kennedy Jr. entered service just after the Second World War and went on to a varied Cold War career. Her Korean War deployment, FRAM modernization, Cuban quarantine duty, and space-program support show how a destroyer designed in the 1940s adapted to new missions.

Now preserved at Battleship Cove, she also houses the Admiral Arleigh Burke National Destroyer Museum.

**Why Visit**
The ship offers a human-scale contrast to the much larger USS Massachusetts and shows how destroyers combined speed, weapons, sensors, and varied assignments in a compact hull. Her preserved setting also helps visitors see the physical consequences of adapting a late-war design for anti-submarine and Cold War service.

**History**
Launched and commissioned in 1945, USS Joseph P. Kennedy Jr. later served in the Korean War, underwent a major FRAM I modernization, participated in the 1962 Cuban quarantine, and supported U.S. crewed-spaceflight recovery work. She was decommissioned in 1973 and acquired for preservation at Battleship Cove the following year.

**Technical information selected**

- Context: selected specifications are as built; the ship was later modernized under FRAM I
- Hull number: DD-850
- Class: Gearing class
- Length: 390 ft 6 in
- Maximum speed: 35 knots
- Main battery as built: six 5-inch/38 guns
- Complement: 367 (official as-built reference)

**Visitor notes**
Battleship Cove currently includes the destroyer on a combined self-guided route with USS Lionfish. Routes and access can change; consult the museum's current tour map, safety guidance, and operating information before traveling.

**Proposed field values**

- `hullNumber`: `DD-850`
- `commissionedYear`: `1945`
- `decommissionedYear`: `1973`
- `preservationStatus`: `PRESERVED`
- `openStatus`: `OPEN`
- `statusNote`: `The destroyer is currently included on Battleship Cove's ship tour, but schedules and the visitor route can change. Check the official hours and tour map before traveling.`
- `statusSourceUrl`: `https://www.battleshipcove.org/hours-and-admission`
- `statusUpdatedAt`: `2026-11-19` (requires the already-identified seed-pipeline support)
- `officialWebsite`: `https://www.battleshipcove.org/uss-joseph-p-kennedy-jr-dd850`
- `wikipediaUrl`: `https://en.wikipedia.org/wiki/USS_Joseph_P._Kennedy_Jr.` (supplemental only)
- Proposed `sourceNotes`: `Service history and specifications are based on the Naval History and Heritage Command, Battleship Cove, and National Park Service heritage material. Visitor information was checked against Battleship Cove on 2026-11-19. Editorial summary by Warship Explorer; confirm current access with the museum before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, verified 2026-11-19. S4 publishes current ship hours, a last-admission rule, and a self-guided map specifically named for USS Joseph P. Kennedy Jr. and USS Lionfish. This supports public inclusion without promising access to a particular compartment. Recheck within 30 days before launch.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Current public visitation | S4 | Use dated `OPEN`; keep access out of durable summary. |
| Korean War and battle stars | S2 | Include Korean service; omit awards from summary. |
| FRAM I modernization | S1, S2 | Include because it explains visible design evolution. |
| Cuban quarantine and Marucla inspection | S2 | Include quarantine at summary level; omit detailed incident from short copy. |
| Spaceflight recovery work | S2, S3 | Include general claim; NPS supports Gemini 6 and 7 specifically. |
| Decommission/preservation dates | S1, S3 | Use 1973 and 1974. |
| Technical values | S2 | Label armament/specification context as “as built” because FRAM altered the ship. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Exact current visitor spaces | A current combined tour map exists, but routes can change. | Do not promise access to named interiors. |
| Ship-specific accessibility | No comprehensive current destroyer-accessibility statement found. | Do not infer inaccessible; use site-level safety/contact guidance. |
| Present-day technical configuration | The ship underwent major FRAM changes; NHHC headline specifications are as built. | Label selected technical facts and avoid mixing configurations. |
| Space capsule recovery wording | Official sources distinguish support/recovery work and individual missions. | Use the broad, well-supported wording in proposed copy. |
| Hero image/license | Not researched in this phase. | Keep image-pending; placeholder is not launch-ready. |
| Expected reopening | No closure or reopening announcement found. | Leave empty. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Battleship Cove, USS Joseph P. Kennedy Jr. | 1 | https://www.battleshipcove.org/uss-joseph-p-kennedy-jr-dd850 | Museum history, FRAM, disposition, current museum identity |
| S2 | U.S. Naval History and Heritage Command, DANFS: Joseph P. Kennedy Jr. | 2 | https://www.history.navy.mil/research/histories/ship-histories/danfs/j/joseph-p-kennedy-jr--dd-850.html | Dates, Korean service, Cuba, space support, as-built specifications |
| S3 | National Park Service, Joseph Patrick Kennedy Jr.: A Dream Unfulfilled | 3 | https://www.nps.gov/articles/000/joseph-patrick-kennedy-jr-a-dream-unfulfilled.htm | Gemini recovery, decommissioning, present location |
| S4 | Battleship Cove, Hours and Admission | 1 | https://www.battleshipcove.org/hours-and-admission | Current ship hours and named combined tour map |
| S5 | National Park Service, National Historic Landmarks by state | 3 | https://www.nps.gov/subjects/nationalhistoriclandmarks/list-of-nhls-by-state.htm | National Historic Landmark listing |
| S6 | Wikipedia, USS Joseph P. Kennedy Jr. | 4, supplemental | https://en.wikipedia.org/wiki/USS_Joseph_P._Kennedy_Jr. | Supplemental reader link only |

All sources were checked on 2026-11-19.

## Outstanding questions requiring review

- Selected technical values are approved with explicit “as built” context retained in `technicalInfo`.
- Confirm whether the Admiral Arleigh Burke National Destroyer Museum name should appear in summary-level copy or only the overview.
- Confirm seed support for Ship `sourceNotes` and `statusUpdatedAt` before implementation.

## Approval checklist

- [x] Identity, relationship, dates, status, and major service verified.
- [x] Technical configuration caveat is explicit.
- [x] Important claims map to official or institutional sources.
- [x] Proposed copy is original and visitor-oriented.
- [x] Access wording avoids promises about named spaces.
- [x] Site-level logistics are not duplicated.
- [x] Editorial wording approved.
- [ ] Image and attribution approved in the later imagery phase.
- [x] Seed implementation approved.
