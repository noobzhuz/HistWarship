# Record research: United States Naval Shipbuilding Museum

## Record control

- Entity type: MuseumSite
- Canonical slug: `united-states-naval-shipbuilding-museum`
- Associated Ship: USS Salem
- Initial and last review date: 2026-11-19
- Research state: Approved for seed implementation

## Existing content assessment

The existing site record has the correct identity, city/country, USS Salem association, a minimal summary, and coordinates that place the map marker at the museum area. It lacks description, verified address, visitor information, accessibility outcome, status, links, attribution, and research dates. Its hero image is a placeholder. The coordinates have not been verified against an authoritative coordinate record in this phase.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Official identity | United States Naval Shipbuilding Museum | High | S1, S2 |
| F2 | Visitor address | 549 South Street, Pier 3, Quincy, MA 02169 | High, current | S2 |
| F3 | Setting | The museum occupies part of the former Fore River Shipyard in Quincy | High | S1, S2 |
| F4 | Principal ship | USS Salem is the museum's preserved ship and primary visitor attraction | High | S1, S3 |
| F5 | Other interpretation | Official exhibit information covers Fore River shipbuilding, military-history collections, weapons, and ship models | High | S4 |
| F6 | Tour model | Self-guided visits are offered; guided tours are available subject to guide availability and advance arrangements | High, time-sensitive | S2 |
| F7 | Transit guidance | Official visitor information identifies MBTA bus routes from Quincy Center and an approximately ten-minute walk from nearby stops | High, time-sensitive | S2 |
| F8 | Current status | Official 2026 season is scheduled through 2026-11-22, with public opening on listed days | High, time-sensitive | S2 |
| F9 | Ship relationship | USS Salem was built at the Quincy yard and returned to Quincy for preservation in 1994 | High | S3, S5 |

## Proposed original English copy

**Summary**
A Quincy museum aboard USS Salem that connects the preserved heavy cruiser with the history of the Fore River Shipyard where she was built.

**Description**
The United States Naval Shipbuilding Museum interprets naval construction and service from a surviving postwar heavy cruiser in the former Fore River Shipyard. USS Salem is the central experience, supported by exhibits on the yard, military history, weapons, and ship models.

The setting gives visitors two connected stories: how a large warship operated and how Quincy's shipbuilding workforce produced vessels for the U.S. Navy.

**Visitor information**
The museum operates seasonally and currently offers self-guided visits; guided tours and group arrangements depend on advance booking and guide availability. Check the official visitor page for current dates, admission, tour arrangements, and transit details before traveling.

**Accessibility information**
Current official guidance describing physical accessibility aboard USS Salem was not located during this review. Visitors with mobility or access requirements should contact the museum before traveling; missing published guidance is not evidence that the museum is inaccessible.

**Proposed field values**

- `address`: `549 South Street, Pier 3, Quincy, MA 02169, United States`
- `openStatus`: `OPEN`
- `statusNote`: `The museum operates seasonally. Confirm current dates, tour availability, and ship access on the official visitor page before traveling.`
- `statusSourceUrl`: `https://www.uss-salem.org/visit/`
- `statusUpdatedAt`: `2026-11-19` (requires the already-identified seed-pipeline support)
- `officialWebsite`: `https://www.uss-salem.org/visit/`
- `wikipediaUrl`: leave empty unless a stable site-specific article is approved; the USS Salem article is a Ship reference, not a substitute site source
- Proposed `sourceNotes`: `Museum identity, visitor guidance, and exhibits were checked against the United States Naval Shipbuilding Museum's official site on 2026-11-19. USS Salem history was cross-checked with the Naval History and Heritage Command. Editorial summary by Warship Explorer; verify current access with the museum before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, verified 2026-11-19. S2 shows that the museum remains in its 2026 operating season through November 22, with public opening on the listed weekend days, and describes admission and tour arrangements. `OPEN` describes an operating seasonal attraction, not continuous daily opening. The status note and dated source are therefore essential. Recheck within 30 days before launch.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Current public operation | S2 | Use dated `OPEN` with seasonal note. |
| Address and transit | S2 | Use official visitor address; keep transient transit details on official-link guidance rather than copying them all. |
| USS Salem relationship | S1, S3, S5 | Include as central site identity. |
| Fore River Shipyard setting | S1, S2, S4 | Include in summary and description. |
| Additional exhibit scope | S4 | Describe categories without copying promotional language. |
| Accessibility | S2 checked; no comprehensive guidance located | State only that current guidance was not confirmed and recommend contact. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Accessibility specifics | Official visit and exhibit pages did not provide comprehensive physical-access guidance. | Retain neutral research outcome; do not infer a negative. |
| Visit duration | No official recommendation found. | Leave empty. |
| Coordinates | Existing coordinates were not verified from an authoritative coordinate source. | Perform separate map QA before implementation; do not move the POI now. |
| Region | Massachusetts is embedded in the current city string; schema supports a separate region but seed pipeline does not. | Normalize only if later approved; no schema change required. |
| Exact exhibit availability | Exhibit pages establish subject matter, not that every area is always open. | Avoid universal availability claims. |
| Hero image/license | Not researched in this phase. | Keep image-pending; placeholder is not launch-ready. |
| Expected reopening | Not applicable; no closure announcement found. | Leave empty. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | United States Naval Shipbuilding Museum, official home page | 1 | https://www.uss-salem.org/ | Official identity, setting, principal ship |
| S2 | United States Naval Shipbuilding Museum, Plan Your Visit | 1 | https://www.uss-salem.org/visit/ | Address, current schedule, tours, transit, contact |
| S3 | United States Naval Shipbuilding Museum, USS Salem exhibit | 1 | https://www.uss-salem.org/exhibits/uss-salem/ | Ship relationship and visitor interpretation |
| S4 | United States Naval Shipbuilding Museum, Exhibits | 1 | https://www.uss-salem.org/exhibits/ | Exhibit scope |
| S5 | U.S. Naval History and Heritage Command, DANFS: Salem III | 2 | https://www.history.navy.mil/research/histories/ship-histories/danfs/s/salem-iii.html | Salem construction, service, and museum transfer |

All sources were checked on 2026-11-19.

## Outstanding questions requiring review

- Approve leaving `visitDurationMinutes` empty rather than adding an editorial estimate.
- Decide whether to normalize `city` and `region` during later implementation; it is not required for this research package.
- Complete a separate coordinate/map-marker QA check.
- Confirm seed support for MuseumSite `statusUpdatedAt` before implementation.

## Approval checklist

- [x] Identity, official address, relationship, and visitor source verified.
- [x] Description and visitor copy are original.
- [x] Current status has official evidence and a review date.
- [x] Accessibility research outcome avoids unsupported negatives.
- [x] Unsupported duration remains empty.
- [ ] Coordinates receive map QA.
- [x] Editorial wording approved.
- [ ] Image and attribution approved in the later imagery phase.
- [x] Seed implementation approved.
