# Record research: Portsmouth Historic Dockyard

## Record control

- Entity type: MuseumSite
- Canonical slug: `portsmouth-historic-dockyard`
- Associated Ship in the launch catalog: HMS Victory (`hms-victory`)
- Initial and last review date: 2026-11-20
- Research state: Approved for seed implementation; required refinements applied

## Existing content assessment

The record correctly identifies Portsmouth Historic Dockyard, its country, approximate location, and HMS Victory association. The existing summary is accurate but minimal. It lacks a description of the multi-attraction destination, address, practical visitor and accessibility information, official links, current status evidence, and attribution. The page must not imply that HMS Victory is the only attraction or that every ticket includes every attraction. The hero image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Official identity | Portsmouth Historic Dockyard | High | S1, S2 |
| F2 | Visitor address | Victory Gate, HM Naval Base, Portsmouth, PO1 3LJ, United Kingdom | High, current | S1, S2, S5 |
| F3 | Associated launch-catalog Ship | HMS Victory is a principal Portsmouth Historic Dockyard attraction | High | S1, S3 |
| F4 | Multi-attraction character | Official listings include HMS Victory, HMS Warrior, HMS M.33, the Mary Rose Museum, Royal Navy Museum galleries, Victory Gallery, and other experiences | High, current | S1, S4 |
| F5 | Ticket differences | Official products include a one-ship-or-museum day ticket, a three-attraction annual ticket, and a wider annual ticket | High, time-sensitive | S4 |
| F6 | Current public operation | Official opening page publishes current site operating arrangements; the official HMS Victory page lists current admission | High, time-sensitive | S2, S3 |
| F7 | General access services | Official accessibility guidance covers attraction-specific routes and services, accessible toilets, wheelchairs or equipment by arrangement, and support contacts | High, time-sensitive | S6 |
| F8 | HMS Victory accessibility | Official guidance documents stairs, rope banisters, low/narrow openings, low light, uneven floors, and date-dependent wheelchair access during conservation | High, time-sensitive | S6 |
| F9 | Transport | Portsmouth Harbour railway station is close to the Dockyard; official travel guidance identifies a visitor car park and disabled parking | High, current | S5 |
| F10 | HMS Victory conservation and access | Victory remains open during major conservation, but deck sections and views may be temporarily restricted | High, time-sensitive | S3 |

## Proposed original English copy

**Summary**

A multi-attraction naval heritage destination in Portsmouth, bringing HMS Victory together with historic ships, museums, galleries, and live conservation.

**Description**

Portsmouth Historic Dockyard presents several centuries of British naval history across preserved ships, purpose-built museums, historic buildings, galleries, and working conservation areas. HMS Victory is the catalog's associated ship, but it forms one part of a much larger destination that also includes other vessels and museum attractions.

The site lets visitors compare different periods and kinds of naval experience in one location. Because attraction access and ticket coverage vary, planning should begin with the official attraction, ticket, and opening pages.

**Visitor information**

Enter through Victory Gate and check current opening information for each intended attraction. Ticket products cover different numbers of ships or museums, so do not assume that every admission option includes the full site. Some experiences are in Gosport and may involve separate transport arrangements. Review the official travel page for rail, parking, and access details before traveling.

**Accessibility information**

Accessibility varies substantially by attraction. The official guide lists level-access galleries and facilities as well as historic ships with stairs, low ceilings, uneven floors, and other constraints. HMS Victory has a limited wheelchair route subject to availability, and conservation can make that route unavailable on certain dates. Visitors with access requirements should consult the attraction-specific guidance and contact the Dockyard before visiting when necessary.

## Proposed seed field values

- `address`: `Victory Gate, HM Naval Base, Portsmouth PO1 3LJ, United Kingdom`
- `visitDurationMinutes`: explicitly seed `null`; no single duration represents this multi-attraction destination
- `openStatus`: `OPEN`
- `statusNote`: `The Dockyard is operating, but attraction hours, ticket coverage, transport links, and conservation-related access can vary. Check the official opening and ticket pages before traveling.`
- `statusSourceUrl`: `https://historicdockyard.co.uk/plan-your-visit/opening-times/`
- `statusUpdatedAt`: `2026-11-20`
- `officialWebsite`: `https://historicdockyard.co.uk/`
- `wikipediaUrl`: `https://en.wikipedia.org/wiki/Portsmouth_Historic_Dockyard` (supplementary only)
- Proposed `sourceNotes`: `Site identity, address, attractions, tickets, travel, and accessibility were checked against Portsmouth Historic Dockyard's official pages on 2026-11-20. HMS Victory's preservation context was cross-checked with Royal Navy Museums. Editorial summary by Warship Explorer; verify current attraction access and ticket coverage before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, verified 2026-11-20. The official opening page publishes current site arrangements, and the official HMS Victory attraction page lists the ship as open with current admission. The status applies to the destination as an operating visitor site; it does not guarantee that every attraction, ferry/waterbus connection, gallery, or historic-ship route is available.

The status should be rechecked within 30 days before launch. HMS Victory's restoration does not make the Dockyard closed, but it does create attraction-specific restrictions that belong in the Ship record and in current official guidance.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Official identity and multi-attraction scope | S1, S4 | Describe the destination broadly without adding new catalog entities. |
| Address and entry point | S1, S2, S5 | Store Victory Gate address; leave coordinates unchanged. |
| Current public operation | S2, S3 | Use dated `OPEN` with exact opening page. |
| Ticket products differ | S4 | Explicitly warn that not every ticket includes every attraction; omit prices. |
| Site-wide accessibility varies | S6 | Use attraction-specific language rather than a universal rating. |
| Travel and distributed attractions | S5, S1 | Mention planning and separate locations without promising waterbus inclusion. |
| HMS Victory remains open during conservation | S3 | Keep detailed limitations on the Ship; summarize only where needed for site planning. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Whole-site visit duration | Official material promotes both single-attraction and multi-attraction visits; one duration would be misleading. | Leave `visitDurationMinutes` unset. |
| One universal accessibility statement | Attractions range from modern level-access museums to historic ships with significant barriers. | Use the nuanced site note and link official attraction-specific guidance. |
| Guaranteed inclusion of every attraction | Ticket coverage differs and operational inclusions can change. | Do not list a universal included set in durable copy. |
| Waterbus/harbor-tour inclusion | Current ticket and operating arrangements have changed over time. | Avoid a durable inclusion claim; direct visitors to current ticket/travel pages. |
| Legal versus visitor postcode | An official legal page has used PO1 3NH, while current visitor, contact, travel, and attraction pages use PO1 3LJ. | Use current visitor-facing PO1 3LJ. |
| Coordinates | Existing coordinates were not reverified through an authoritative coordinate source. | Defer to coordinate QA; do not change. |
| Hero image/license | Not researched in this phase. | Keep image pending for Step 8.4. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Portsmouth Historic Dockyard, official home | 1 | https://historicdockyard.co.uk/ | Identity, attraction scope, visitor address |
| S2 | Portsmouth Historic Dockyard, Opening times | 1 | https://historicdockyard.co.uk/plan-your-visit/opening-times/ | Current site operation and seasonal entry arrangements |
| S3 | Portsmouth Historic Dockyard, HMS Victory | 1 | https://historicdockyard.co.uk/attractions/hms-victory/ | Ship association, current admission, conservation access |
| S4 | Portsmouth Historic Dockyard, Ticket information | 1 | https://historicdockyard.co.uk/new-tickets/ | Different ticket products and attraction selection |
| S5 | Portsmouth Historic Dockyard, Getting to us | 1 | https://historicdockyard.co.uk/plan-your-visit/getting-to-us/ | Address, rail, parking, and travel planning |
| S6 | Portsmouth Historic Dockyard, Accessibility | 1 | https://historicdockyard.co.uk/help-and-information/accessibility/ | Attraction-specific accessibility and facilities |
| S7 | Royal Navy Museums, HMS Victory Facts | 1 | https://www.royalnavymuseums.org.uk/hms-victory-facts | Preservation and institutional cross-check |
| S8 | Wikipedia, Portsmouth Historic Dockyard | 4, supplementary | https://en.wikipedia.org/wiki/Portsmouth_Historic_Dockyard | Supplemental reader link only |

All sources were checked on 2026-11-20.

## Outstanding editorial questions

- Leaving `visitDurationMinutes` null is approved for a destination whose ticket products and visit scope differ substantially.
- Approve the explicit ticket caveat as essential visitor information rather than storing volatile prices or inclusions.
- Decide whether future UI needs dedicated links for accessibility, travel, and ticket information; the current schema stores only one official website plus status source.
- Complete separate map-coordinate QA before launch.

## Approval checklist

- [x] Identity, address, multi-attraction scope, and HMS Victory relationship verified.
- [x] Current `OPEN` status has official evidence and a review date.
- [x] Ticket differences are accurately represented without copying prices.
- [x] Proposed copy is original and visitor-oriented.
- [x] Accessibility wording reflects attraction-level differences.
- [x] Unsupported whole-site duration is omitted.
- [ ] Coordinates receive separate map QA.
- [x] Editorial wording approved.
- [ ] Image and attribution approved in the later imagery phase.
- [x] Seed implementation approved.
