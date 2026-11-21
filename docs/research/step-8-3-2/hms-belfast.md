# Record research: HMS Belfast

## Record control

- Entity type: Ship
- Canonical slug: `hms-belfast`
- Associated MuseumSite: HMS Belfast (`hms-belfast-site`)
- Initial and last review date: 2026-11-20
- Research state: Approved for seed implementation; required refinements applied

## Existing content assessment

The record has the correct name, Town-class identity, light-cruiser type, launch year, country, and site relationship. Its one-sentence summary is broadly accurate but too sparse for launch: it omits the Battle of North Cape, D-Day, preservation context, visitor value, practical access cautions, status evidence, technical facts, and attribution. The hero image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Identity | HMS Belfast, Town-class light cruiser; preserved by IWM in London | High | S1, S2, S6 |
| F2 | Identifier | Pennant number C35 | Medium-high | S6, S7; S10 supplementary |
| F3 | Construction and entry to service | Built by Harland & Wolff in Belfast; launched 17 March 1938; commissioned 5 August 1939 | High | S1, S3, S6 |
| F4 | Early wartime damage | Struck a magnetic mine in November 1939 and was out of service for about three years during repair and reconstruction | High | S1, S3 |
| F5 | Second World War service | Escorted Arctic convoys, contributed at the Battle of North Cape, and supported the Normandy landings | High | S1, S3 |
| F6 | Postwar service | Served during the Korean War in 1950–1952 | High | S1, S3 |
| F7 | Retirement and preservation | Retired from service in 1963; opened to the public in London on 21 October 1971; transferred to IWM ownership in 1978 | High | S1, S3 |
| F8 | Selected physical facts | About 187 m overall; displacement recorded by IWM as 11,553 tons; twelve 6-inch main guns; historical complement about 950 in IWM visitor interpretation | High for length/displacement; medium-high for contextual complement | S2, S3, S6 |
| F9 | Current public admission | IWM offers general-admission bookings for dates covering the research date through 31 March 2027 | High, time-sensitive | S4 |
| F10 | Route constraints | IWM's visitor map warns about ladders and overhead/floor-level hazards; a current Second World War guided route uses vertical ladders | High, time-sensitive | S5, S8 |
| F11 | Access varies by route/date | A current one-level guided route is described for wheelchair users and people with restricted mobility, while IWM warns that step-free access may be unavailable on some dates | High, time-sensitive | S9, S11 |

## Proposed original English copy

**Summary**

A preserved Town-class light cruiser whose service links the Arctic convoys, the Battle of North Cape, D-Day, and the Korean War.

**Overview**

HMS Belfast is a Royal Navy Town-class light cruiser launched in 1938 and preserved on the River Thames. Her service spans some of the most demanding naval operations of the Second World War, followed by postwar deployment in East Asia and combat during the Korean War.

Now part of Imperial War Museums, the ship connects large-scale naval events with the work and living conditions of the people who operated a complex twentieth-century warship.

**Why Visit**

Seeing Belfast in person makes the cruiser's scale and tightly layered design tangible in a way that plans and photographs cannot. The current visitor experience interprets command, weapons, engineering, medical, and living functions across the ship, while the Thames setting places a major preserved warship within central London. Routes differ in physical difficulty and availability, so no particular deck or compartment should be assumed open without checking current guidance.

**History**

Launched in Belfast in March 1938 and commissioned in August 1939, HMS Belfast was badly damaged by a magnetic mine only months into the Second World War. After extensive repair and reconstruction, she escorted Arctic convoys, helped engage Scharnhorst at the Battle of North Cape, and supported the Normandy landings with naval gunfire. She later served in East Asia and during the Korean War. Retired from Royal Navy service in 1963, she was saved from disposal, opened to the public in London in 1971, and became part of Imperial War Museums in 1978.

**Technical information selected**

- Pennant number: C35
- Class: Town class
- Type: Light cruiser
- Length overall: about 613 ft / 187 m
- Displacement: 11,553 tons in the IWM source
- Main battery: twelve 6-inch guns
- Historical complement: about 950 in IWM's visitor interpretation; crew size varied by period and role

**Visitor notes**

HMS Belfast is a historic warship with ladders, restricted clearances, and overhead and floor-level hazards. Current admission is available, but routes and step-free access can vary by date and by tour. Consult IWM's current access information and booking calendar before traveling, especially for mobility or other access requirements.

## Proposed seed field values

- `hullNumber`: `C35`
- `commissionedYear`: `1939`
- `decommissionedYear`: `1963`
- `preservationStatus`: `PRESERVED`
- `openStatus`: `OPEN`
- `statusNote`: `Visitor routes and step-free access can vary by date. Check IWM's current booking and access guidance before traveling.`
- `statusSourceUrl`: `https://tickets.iwm.org.uk/category/58812?branches_branchID=2996`
- `statusUpdatedAt`: `2026-11-20`
- `officialWebsite`: `https://www.iwm.org.uk/visits/hms-belfast`
- `wikipediaUrl`: `https://en.wikipedia.org/wiki/HMS_Belfast` (supplementary only)
- Proposed `sourceNotes`: `History and visitor interpretation were checked against Imperial War Museums, with dimensions cross-checked against National Historic Ships UK. Current admission and route guidance were reviewed on 2026-11-20. Editorial summary by Warship Explorer; confirm current access with IWM before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, verified 2026-11-20. IWM's official ticket portal offers HMS Belfast general-admission bookings for a date range that includes the research date and extends through 31 March 2027. This is stronger current operational evidence than older published hours.

The finding does not establish that every deck, compartment, tour, or step-free route is available. IWM's current ticket material says step-free access may be unavailable on some dates, and its tour pages show materially different physical routes. Recheck within 30 days before launch.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Town-class light cruiser and London preservation | S1, S2, S6 | Retain existing class/type and add preservation context. |
| Launch, commission, major service, retirement | S1, S3 | Use concise milestones without reproducing source prose. |
| C35 pennant number | S7, S10, supported by S6 institutional record context | Store as `hullNumber`; label as pennant number in rendered technical data. |
| Current public operation | S4 | Use dated `OPEN`; do not copy prices or hours. |
| Visitor value across ship systems | S5 plus S1 | Describe interpreted functions generally; do not promise specific compartments. |
| Physical and step-free limitations | S5, S8, S9, S11 | State that routes vary; avoid blanket accessible/inaccessible claims. |
| Selected dimensions and armament | S2, S3, S6 | Use only a compact set; contextualize variable crew figures. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Exact class label | National Historic Ships calls the vessel a Southampton-class cruiser, while IWM and standard cataloging use Town class; Belfast is commonly treated as part of the Edinburgh subgroup. | Preserve the existing broad `Town class`; do not introduce a contested finer label in V1. |
| Exact displacement basis | IWM states 11,553 tons; other references distinguish standard and full-load values. | Retain the source-qualified IWM value rather than presenting it as a universal configuration. |
| Crew complement | IWM interprets a 950-strong crew, while numbers varied by date and role. | Store only with explicit historical context; do not present as fixed for the ship's entire career. |
| Every visitor space | Published maps show interpreted spaces but availability can change. | Do not promise access to named compartments in durable copy. |
| Ship-wide accessibility | Official evidence establishes both barriers and some adapted routes, not a single ship-wide classification. | Keep nuanced planning guidance at the MuseumSite level and concise caution here. |
| Visit duration | No current general IWM recommendation was verified. An event FAQ suggests allowing extra time, but it is not a general planning standard. | Leave unset. |
| Main IWM visitor/access pages | Returned HTTP 403 to the research tool. | Record the limitation; use the accessible official ticket portal and IWM-hosted materials for proposed claims. |
| Hero image/license | Not researched in this phase. | Keep image pending for Step 8.4. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Imperial War Museums, HMS Belfast centenary factsheet | 1 | https://www.iwm.org.uk/sites/default/files/hmsb_factsheet_centenary.pdf | Launch, commission, mine damage, service, preservation, visitor interpretation |
| S2 | Imperial War Museums, HMS Belfast institutional information file | 1 | https://www.iwm.org.uk/file-download/download/public/2703 | Displacement, visitor interpretation, preservation context, address |
| S3 | Imperial War Museums, HMS Belfast service-history press material | 1 | https://www.iwm.org.uk/sites/default/files/press-release/HMS_Belfast%20DDay_Veterans_Event.pdf | Commission date, service chronology, 1963 retirement, 1971 opening |
| S4 | Imperial War Museums ticket portal, HMS Belfast General Admission | 1 | https://tickets.iwm.org.uk/category/58812?branches_branchID=2996 | Current public admission and booking window |
| S5 | Imperial War Museums, HMS Belfast visitor map | 1 | https://www.iwm.org.uk/sites/default/files/files/2021-08/HMSB_Visitor_Map_2021_Final.pdf | Route structure and physical hazards; not current space availability |
| S6 | National Historic Ships UK, HMS Belfast register entry | 2 | https://www.nationalhistoricships.org.uk/register/123/hms-belfast | Builder, construction, dimensions, preserved location |
| S7 | Royal Museums Greenwich, HMS Belfast (C35) ship-plan record | 3 | https://prints.rmg.co.uk/collections/ship-plans/products/ship-plan-of-royal-navy-light-cruiser-hms-belfast-c35-1938-j8786 | C35 identifier corroboration |
| S8 | Imperial War Museums ticket portal, Second World War guided tour | 1 | https://tickets.iwm.org.uk/event-tickets/64437?branches_branchID=2996&catID=61648 | Vertical-ladder route and mobility limitation |
| S9 | Imperial War Museums ticket portal, Sailors' Stories tour | 1 | https://tickets.iwm.org.uk/event-tickets/76480?branches.branchID=2996&catID=71776 | Current one-level route with threshold cautions |
| S10 | Wikipedia, HMS Belfast | 4, supplementary | https://en.wikipedia.org/wiki/HMS_Belfast | Supplemental reader link and identifier cross-check only |
| S11 | Imperial War Museums ticket portal, current concession admission | 1 | https://tickets.iwm.org.uk/event-tickets/72928?branches.branchID=2996&catID=68420 | Date-specific absence of step-free access |
| S12 | Imperial War Museums, main visitor page | 1, inaccessible in tool | https://www.iwm.org.uk/visits/hms-belfast | Canonical official website; HTTP 403 during research |
| S13 | Imperial War Museums, access page | 1, inaccessible in tool | https://www.iwm.org.uk/visits/hms-belfast/access | Canonical access URL; HTTP 403 during research |

All accessible sources were checked on 2026-11-20.

## Outstanding editorial questions

- Approve `C35` for `hullNumber`, while rendering it as a pennant number rather than a U.S.-style hull number.
- Approve the compact selected facts and the explicit qualification on displacement and complement.
- Approve `decommissionedYear: 1963` based on IWM's “retired from service” wording, despite an older IWM factsheet describing the beginning of the pay-off process in 1962.
- Decide whether the main IWM visitor page or current ticket category should be the long-term `statusSourceUrl`; the ticket category provides the fresher operational evidence.

## Approval checklist

- [x] Identity, relationship, class, type, nation, and key dates verified.
- [x] Important claims map to official or institutional sources.
- [x] Proposed copy is original and visitor-oriented.
- [x] Status uses current official evidence and a research date.
- [x] Access wording is bounded by current official guidance.
- [x] Unsupported duration and compartment guarantees are omitted.
- [x] Editorial wording approved.
- [ ] Image and attribution approved in the later imagery phase.
- [x] Seed implementation approved.
