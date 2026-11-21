# Record research: USS Lionfish (SS-298)

## Record control

- Entity type: Ship
- Canonical slug: `uss-lionfish`
- Associated MuseumSite: Battleship Cove
- Initial and last review date: 2026-11-19
- Research state: Approved for seed implementation

## Existing content assessment

The record has the correct identity, class, type, launch year, country, and association. Its only narrative is a short summary that embeds the time-sensitive claim “open to visitors.” It has no structured status evidence, overview, Why Visit, history, visitor notes, technical facts, or links, and its image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Identity | USS Lionfish (SS-298), Balao-class submarine | High | S1, S2 |
| F2 | Construction dates | Laid down 1942-12-15; launched 1943-11-07; commissioned 1944-11-01 | High | S1, S2 |
| F3 | Wartime service | Completed two Pacific war patrols in 1945 | High | S1, S2 |
| F4 | Postwar service | Decommissioned 1946-01-16; recommissioned 1951-01-31; finally decommissioned 1953-12-15 | High | S1, S2 |
| F5 | Preservation history | Official museum history says Lionfish became a permanent Battleship Cove display in 1973 | Medium-high | S1 |
| F6 | Selected as-built facts | 311 ft 9 in long; 20.25 knots surfaced; ten 21-inch torpedo tubes; complement 66 | High | S2 |
| F7 | Current visitor evidence | Official current page lists operating hours for the ships and provides a combined USS Joseph P. Kennedy Jr./USS Lionfish self-guided tour map | High, time-sensitive | S3 |
| F8 | General route constraints | Official safety guidance warns of steep ladders, narrow passageways, small doors, and deck obstructions on the historic ships | High, time-sensitive | S4 |
| F9 | Heritage status | USS Lionfish is listed as a National Historic Landmark | High | S5 |

## Proposed original English copy

**Summary**
A preserved Balao-class submarine at Battleship Cove, representing the U.S. fleet submarines that carried the Pacific undersea campaign late in the Second World War.

**Overview**
USS Lionfish entered service late in 1944 and completed two Pacific war patrols before the end of the Second World War. She later returned briefly to active service and served as a reserve training submarine before preservation.

Displayed beside much larger surface ships at Battleship Cove, Lionfish provides a compact counterpoint to the battleship and destroyer collection.

**Why Visit**
Lionfish's narrow hull and tightly concentrated machinery, weapons, and crew functions make the physical constraints of a fleet submarine easier to understand. Her position beside Massachusetts and Joseph P. Kennedy Jr. also lets visitors compare three very different naval roles and scales in one museum setting.

**History**
Launched in 1943 and commissioned in 1944, USS Lionfish carried out two Pacific war patrols in 1945. She was decommissioned in 1946, returned to service from 1951 to 1953, and then supported reserve training in Providence. Battleship Cove records that she was placed on permanent display in 1973.

**Technical information selected**

- Hull number: SS-298
- Class: Balao class
- Length: 311 ft 9 in
- Surface speed: 20.25 knots
- Torpedo armament: ten 21-inch tubes
- Complement: 66 (official as-built reference)

**Visitor notes**
Battleship Cove currently includes Lionfish on a combined self-guided route with USS Joseph P. Kennedy Jr. Conditions and access can change; consult the museum's current tour map, safety guidance, and operating information before traveling.

**Proposed field values**

- `hullNumber`: `SS-298`
- `commissionedYear`: `1944`
- `decommissionedYear`: `1953` (final Navy decommissioning, not the later museum-display date)
- `preservationStatus`: `PRESERVED`
- `openStatus`: `OPEN`
- `statusNote`: `Lionfish is currently included on Battleship Cove's ship tour, but schedules and the visitor route can change. Check the official hours and tour map before traveling.`
- `statusSourceUrl`: `https://www.battleshipcove.org/hours-and-admission`
- `statusUpdatedAt`: `2026-11-19` (requires the already-identified seed-pipeline support)
- `officialWebsite`: `https://www.battleshipcove.org/uss-lionfish-ss298`
- `wikipediaUrl`: `https://en.wikipedia.org/wiki/USS_Lionfish` (supplemental only)
- Proposed `sourceNotes`: `Service history and specifications are based on the Naval History and Heritage Command and Battleship Cove's official ship history. Visitor information was checked against Battleship Cove on 2026-11-19. Editorial summary by Warship Explorer; confirm current access with the museum before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, verified 2026-11-19. S3 currently publishes operating hours for the ships, a last-admission rule, and a downloadable self-guided map explicitly named for USS Joseph P. Kennedy Jr. and USS Lionfish. This establishes current visitor inclusion without assuming every compartment is available. Recheck within 30 days before launch.

The existing summary's open claim is therefore supported on the research date, but it is poor durable summary content because it can become stale. The proposed summary removes the access claim and places it in dated structured status fields.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Current visitor access | S3 | Use dated `OPEN`; remove volatile wording from summary. |
| Two Pacific war patrols | S1, S2 | Include in overview/history. |
| Final decommission year | S1, S2 | Use 1953; do not confuse 1971 striking or 1973 display with decommissioning. |
| Permanent display from 1973 | S1 | Use with museum attribution; NHHC's DANFS entry does not cover the museum transfer. |
| Physical constraints | S4 plus vessel dimensions from S2 | Describe the experiential value carefully; do not promise entry to named compartments. |
| Technical values | S2 | Use selected as-built scalar facts. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Exact spaces currently open | The official combined tour map is linked, but route details may change. | Do not promise access to a compartment or station. |
| Ship-specific accessibility | No comprehensive official Lionfish accessibility statement was found. | Do not infer inaccessible; direct visitors to site guidance/contact. |
| Striking date | The museum page states 1971; the checked NHHC entry ends before transfer. | Not needed in launch copy; omit unless a second institutional source is added. |
| Visit duration | No official ship-specific duration found. | Leave empty/not applicable. |
| Hero image/license | Not researched in this phase. | Keep image-pending; placeholder is not launch-ready. |
| Expected reopening | No closure or reopening announcement found. | Leave empty. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Battleship Cove, USS Lionfish | 1 | https://www.battleshipcove.org/uss-lionfish-ss298 | Museum history, two patrols, preservation timeline |
| S2 | U.S. Naval History and Heritage Command, DANFS: Lionfish | 2 | https://www.history.navy.mil/research/histories/ship-histories/danfs/l/lionfish.html | Dates, service, decommissioning, specifications |
| S3 | Battleship Cove, Hours and Admission | 1 | https://www.battleshipcove.org/hours-and-admission | Current ship hours and named combined tour map |
| S4 | Battleship Cove, Safety | 1 | https://www.battleshipcove.org/safety | General shipboard safety and physical constraints |
| S5 | National Park Service, NHLs by state | 3 | https://www.nps.gov/subjects/nationalhistoriclandmarks/list-of-nhls-by-state.htm | National Historic Landmark listing |
| S6 | Wikipedia, USS Lionfish | 4, supplemental | https://en.wikipedia.org/wiki/USS_Lionfish | Supplemental reader link only |

All sources were checked on 2026-11-19.

## Outstanding questions requiring review

- Approve removing the time-sensitive “open to visitors” claim from the summary while retaining a dated `OPEN` status.
- Approve the experiential Why Visit copy without interpreting it as a promise of interior-compartment access.
- Confirm seed support for Ship `sourceNotes` and `statusUpdatedAt` before implementation.

## Approval checklist

- [x] Identity, relationship, dates, status, and service verified.
- [x] The existing access claim was checked against a current official source.
- [x] Important claims map to official or institutional sources.
- [x] Proposed copy is original and visitor-oriented.
- [x] Access wording does not promise specific spaces.
- [x] Unknown accessibility is not presented as a confirmed negative.
- [x] Editorial wording approved.
- [ ] Image and attribution approved in the later imagery phase.
- [x] Seed implementation approved.
