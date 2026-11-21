# Record research: HMS Belfast MuseumSite

## Record control

- Entity type: MuseumSite
- Canonical slug: `hms-belfast-site`
- Associated Ship in the launch catalog: HMS Belfast (`hms-belfast`)
- Initial and last review date: 2026-11-20
- Research state: Approved for seed implementation; required refinements applied

## Existing content assessment

The site record correctly identifies the London attraction, country, approximate Thames location, and HMS Belfast association. Its short summary is accurate but no description, address, visitor planning, accessibility, official links, status evidence, or source notes are present. Because the MuseumSite and Ship describe the same physical attraction, the site record should carry logistics and access guidance while the Ship record carries most history and technical interpretation. The hero image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Official identity | HMS Belfast, an Imperial War Museums branch and preserved ship attraction | High | S1, S2, S4 |
| F2 | Address | The Queen's Walk, London, SE1 2JH, United Kingdom | High | S2 |
| F3 | Associated catalog Ship | HMS Belfast is the attraction's preserved vessel | High | S1, S4 |
| F4 | Setting | Moored on the River Thames in central London, near Tower Bridge | High | S2, S4 |
| F5 | Current public operation | Official ticket portal offers general-admission dates covering the research date through 31 March 2027 | High, time-sensitive | S3 |
| F6 | Physical visitor conditions | IWM visitor material warns about ladders and overhead/floor-level hazards | High | S4 |
| F7 | Route-specific access | Some current tours require vertical ladders; another current one-level route is intended for wheelchair users and people with restricted mobility, with doorway/hatch thresholds | High, time-sensitive | S5, S6 |
| F8 | Date-specific step-free access | IWM says step-free access may be unavailable on some dates and marks affected dates in the booking calendar | High, time-sensitive | S7 |

## Proposed original English copy

**Summary**

Imperial War Museums' preserved Town-class cruiser on the River Thames, offering a shipboard museum experience in central London.

**Description**

HMS Belfast is both the museum site and its principal historic object: a preserved Royal Navy light cruiser moored on the Thames. The ship's interpretation connects twentieth-century naval operations with the work, living conditions, and organization of the people aboard.

The central London setting makes Belfast easy to combine with other heritage visits, but the experience remains a route through a historic warship rather than a conventional level-floor museum.

**Visitor information**

Book or check current admission through IWM before traveling. The route can include ladders, low or restricted clearances, and overhead and floor-level hazards. Tour formats and available areas vary, so use the official booking and access pages for date-specific information.

**Accessibility information**

Access varies by route and date. IWM currently describes both routes requiring vertical ladders and a one-level guided option designed for visitors with restricted mobility, while warning that step-free access may be unavailable on some dates. This does not establish that the whole ship is either accessible or inaccessible. Visitors with access requirements should review the selected date and contact IWM when needed.

## Proposed seed field values

- `address`: `The Queen's Walk, London SE1 2JH, United Kingdom`
- `visitDurationMinutes`: explicitly seed `null`; no current general recommendation was verified
- `openStatus`: `OPEN`
- `statusNote`: `Admission is available, but visitor routes and step-free access can vary by date. Check IWM's booking calendar and access guidance before traveling.`
- `statusSourceUrl`: `https://tickets.iwm.org.uk/category/58812?branches_branchID=2996`
- `statusUpdatedAt`: `2026-11-20`
- `officialWebsite`: `https://www.iwm.org.uk/visits/hms-belfast`
- `wikipediaUrl`: leave unset to avoid duplicating the Ship's supplemental link unless product review prefers a shared URL
- Proposed `sourceNotes`: `Museum identity, address, visitor route, and access guidance were checked against Imperial War Museums sources. Current admission was verified through IWM's official ticket portal on 2026-11-20. Editorial summary by Warship Explorer; confirm date-specific access before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, verified 2026-11-20. IWM's official ticket portal offers general admission for a date range that covers the research date and extends through 31 March 2027. This confirms public operation but not the availability of every route or step-free access on every date. Recheck within 30 days before launch.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Official attraction and Ship association | S1, S2 | Preserve the one-Ship relationship and avoid creating a duplicate entity. |
| Current public operation | S3 | Use dated `OPEN`; do not copy prices or hours. |
| Address and Thames setting | S2 | Store the official visitor address; do not change coordinates in this phase. |
| Historic-ship hazards | S4, S5 | Provide practical caution without declaring total inaccessibility. |
| Variable accessible routes | S6, S7 | Explain route/date dependence and direct visitors to IWM. |
| Site-versus-Ship editorial split | S1–S7 plus content standard | Put logistics/access here; keep service narrative on the Ship record. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Comprehensive accessibility | Available material documents both barriers and adaptations, not a universal classification. | Use the nuanced note above and recommend date-specific checking. |
| Visit duration | No current general IWM duration recommendation was verified. | Leave unset. |
| Current daily hours/prices | Time-sensitive and unnecessary in durable seed copy. | Link to official visitor/ticket pages rather than storing values. |
| Main visitor/access pages | Returned HTTP 403 to the research tool. | Record the limitation and rely on accessible IWM ticket/tour pages and hosted documents. |
| Coordinates | Existing values were not checked against an authoritative coordinate source. | Defer to coordinate QA; do not change. |
| Hero image/license | Not researched in this phase. | Keep image pending for Step 8.4. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Imperial War Museums, HMS Belfast main visitor page | 1, inaccessible in tool | https://www.iwm.org.uk/visits/hms-belfast | Canonical identity and official website; HTTP 403 during research |
| S2 | Imperial War Museums, HMS Belfast institutional information file | 1 | https://www.iwm.org.uk/file-download/download/public/2703 | Address, setting, museum context |
| S3 | Imperial War Museums ticket portal, HMS Belfast General Admission | 1 | https://tickets.iwm.org.uk/category/58812?branches_branchID=2996 | Current public admission and booking window |
| S4 | Imperial War Museums, HMS Belfast visitor map | 1 | https://www.iwm.org.uk/sites/default/files/files/2021-08/HMSB_Visitor_Map_2021_Final.pdf | Route structure and physical hazards |
| S5 | Imperial War Museums ticket portal, Second World War guided tour | 1 | https://tickets.iwm.org.uk/event-tickets/64437?branches_branchID=2996&catID=61648 | Vertical-ladder route and mobility warning |
| S6 | Imperial War Museums ticket portal, Sailors' Stories tour | 1 | https://tickets.iwm.org.uk/event-tickets/76480?branches.branchID=2996&catID=71776 | One-level current route and threshold caveat |
| S7 | Imperial War Museums ticket portal, current concession admission | 1 | https://tickets.iwm.org.uk/event-tickets/72928?branches.branchID=2996&catID=68420 | Date-specific step-free-access warning |
| S8 | Imperial War Museums, HMS Belfast access page | 1, inaccessible in tool | https://www.iwm.org.uk/visits/hms-belfast/access | Canonical access URL; HTTP 403 during research |

All accessible sources were checked on 2026-11-20.

## Outstanding editorial questions

- Approve the site/Ship content split so that useful logistics are not repeated in both records.
- Leaving `visitDurationMinutes` null and site `wikipediaUrl` unset is approved.
- Decide whether future UI should present a direct access-page link in addition to `officialWebsite`; the current schema has no dedicated accessibility URL.

## Approval checklist

- [x] Identity, address, setting, and Ship relationship verified.
- [x] Current `OPEN` status has official evidence and a review date.
- [x] Proposed copy is original and visitor-oriented.
- [x] Accessibility wording distinguishes known barriers from a blanket negative conclusion.
- [x] Unsupported duration is omitted.
- [ ] Coordinates receive separate map QA.
- [x] Editorial wording approved.
- [ ] Image and attribution approved in the later imagery phase.
- [x] Seed implementation approved.
