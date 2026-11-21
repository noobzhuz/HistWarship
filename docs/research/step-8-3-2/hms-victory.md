# Record research: HMS Victory

## Record control

- Entity type: Ship
- Canonical slug: `hms-victory`
- Associated MuseumSite: Portsmouth Historic Dockyard
- Initial and last review date: 2026-11-20
- Research state: Approved for seed implementation; required refinements applied

## Existing content assessment

The record has the correct identity, first-rate ship-of-the-line type, launch year, country, and site association. Its summary accurately links Victory with Nelson and Trafalgar, and its “oldest commissioned warship” claim is supported by official Royal Navy Museums material. However, the record is far below the launch standard: it lacks broader service and preservation context, visitor value, conservation and access cautions, selected technical facts, status evidence, official links, and attribution. The hero image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Identity | HMS Victory, a 104-gun first-rate ship of the line | High | S1, S2, S4 |
| F2 | Construction and launch | Completed/first floated at Chatham in 1765 after construction beginning in 1759 | High | S2, S3 |
| F3 | Early career | Spent her first thirteen years in reserve, was first commissioned in 1778, and later served in the American War of Independence and French Revolutionary Wars | High | S2, S6, S10 |
| F4 | Trafalgar | Served as Vice-Admiral Lord Nelson's flagship at the Battle of Trafalgar in 1805 | High | S1, S2, S4 |
| F5 | Ongoing commission | Remains a commissioned Royal Navy ship and the flagship of the First Sea Lord | High | S2, S3, S5 |
| F6 | Preservation milestones | Entered Portsmouth's No. 2 dry dock in 1922 and officially opened to the public in 1928 | High | S2, S3 |
| F7 | Selected facts | 227 ft long; about 3,500 tons displacement; 104 guns and 821 crew at Trafalgar; official visitor page lists 9 knots | High, with configuration context | S1, S2 |
| F8 | Current conservation | Major structural conservation began in 2022 and includes replacing or repairing decayed frames and planking, with scaffolding around and aboard the ship | High, time-sensitive | S1, S5, S7 |
| F9 | Current public status | Official attraction page states that Victory remains open throughout conservation | High, time-sensitive | S1 |
| F10 | Current access limitations | Some deck sections may be temporarily closed or views restricted; official accessibility guidance documents stairs, rope banisters, low/narrow doorways, low light, uneven floors, and wet upper decks | High, time-sensitive | S1, S8 |

## Proposed original English copy

**Summary**

Nelson's flagship at Trafalgar, preserved at Portsmouth as a still-commissioned Royal Navy first-rate undergoing major conservation.

**Overview**

HMS Victory is a wooden first-rate ship of the line completed in 1765. Her long career included service in the American War of Independence and the French Revolutionary and Napoleonic Wars, but she is best known as Vice-Admiral Lord Nelson's flagship at the Battle of Trafalgar in 1805.

Victory remains a commissioned Royal Navy ship and is preserved in Portsmouth's No. 2 dry dock. The ship is now both a historic vessel and an active conservation site, revealing how a large Georgian warship was built, operated, repaired, and interpreted across more than two and a half centuries.

**Why Visit**

Victory offers a direct encounter with the scale, crowded working environment, and layered construction of a Georgian first-rate. The current experience combines the ship's Trafalgar story with views of a major live conservation project, making preservation itself part of the visit. Scaffolding and temporary route changes mean that particular decks, cabins, or views should not be promised in advance.

**History**

Completed at Chatham in 1765, HMS Victory spent her early years in reserve and was first commissioned in 1778 before serving in major late-eighteenth-century conflicts. In 1805 she led one of the British columns at Trafalgar as Nelson's flagship. Victory later took on harbor and ceremonial roles, entered No. 2 dry dock at Portsmouth in 1922, and opened officially to the public in 1928. She remains in commission and continues as the flagship of the First Sea Lord while Royal Navy Museums carries out a long-term structural conservation programme.

**Technical information selected**

- Rating/type: 104-gun first-rate ship of the line
- Completed/first floated: 1765
- Length: 227 ft
- Displacement: about 3,500 tons
- Trafalgar armament: 104 guns
- Trafalgar complement: 821
- Speed: 9 knots on the official visitor facts page

These values describe Victory in historical contexts and should not imply a single unchanged configuration across her long career.

**Visitor notes**

HMS Victory remains open during major conservation, but scaffolding surrounds and extends aboard the ship, and some areas or views may be temporarily restricted. The historic route includes stairs, rope banisters, low and narrow openings, low light, and uneven floors. Check the official attraction and accessibility pages before traveling; current official guidance says wheelchair access and route availability can change during the work.

## Proposed seed field values

- `commissionedYear`: `1778` (first commission, per Historic England)
- `decommissionedYear`: explicitly seed `null`; Victory remains commissioned
- `preservationStatus`: `RESTORATION`
- `openStatus`: `OPEN`
- `statusNote`: `HMS Victory remains open during major conservation, but scaffolding, temporary closures, restricted views, and accessible-route availability can change. Check the official attraction and accessibility pages before traveling.`
- `statusSourceUrl`: `https://historicdockyard.co.uk/attractions/hms-victory/`
- `statusUpdatedAt`: `2026-11-20`
- `officialWebsite`: `https://historicdockyard.co.uk/attractions/hms-victory/`
- `wikipediaUrl`: `https://en.wikipedia.org/wiki/HMS_Victory` (supplementary only)
- Proposed `sourceNotes`: `History, continuing commission, and selected specifications were checked against Royal Navy Museums and Royal Navy sources. Current conservation, admission, and access guidance were reviewed on Portsmouth Historic Dockyard's official pages on 2026-11-20. Editorial summary by Warship Explorer; confirm current routes before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, verified 2026-11-20. The official Portsmouth Historic Dockyard attraction page explicitly says that Victory remains open throughout the conservation programme and publishes current opening information and ticket access.

Conservation is not treated as closure. The same official page says that scaffolding is assembled around and aboard the ship, that some sections across decks are temporarily closed, and that some views are restricted. Royal Navy reporting from January 2026 describes the ship being enclosed for the next phase while new visitor viewing platforms support continued public interpretation. Recheck within 30 days before launch and after any major conservation notice.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| 104-gun first-rate identity | S1, S2, S4 | Preserve the existing class/type concept; avoid inventing a conventional class name. |
| 1765 completion/launch | S2, S3 | Keep `launched: 1765`; describe as completed/first floated in narrative. |
| Trafalgar and broader service | S2, S4, S6 | Center Trafalgar but acknowledge earlier service. |
| Continuing commission | S2, S3, S5 | Do not set `decommissionedYear`; use precise still-commissioned wording. |
| Current `OPEN` during restoration | S1, S7 | Store `OPEN` separately from `RESTORATION`. |
| Temporary closures and access constraints | S1, S8 | Put in status/visitor notes; never promise every deck or cabin. |
| Selected technical values | S1, S2 | Label guns and complement as Trafalgar context; avoid a timeless specification dump. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Conventional decommissioning date | Official sources state that Victory remains commissioned. | Leave `decommissionedYear` unset. |
| Meaning of commissioning year | Historic England identifies 1778 as Victory's first commission, while the ship was commissioned for more than one active period and remains commissioned today. | Use `commissionedYear: 1778` and make the “first commission” context explicit in narrative/source notes. |
| Class name | Official sources describe a first-rate ship of the line rather than relying on a modern class label. | Retain existing `104-gun first-rate`; do not force `Victory class`. |
| “Built 1759” wording | The visitor quick-facts page uses 1759, while official history identifies 1765 completion/first floating. | Keep `launched: 1765`; explain construction beginning in 1759 only in context. |
| Restoration completion date | Sources describe at least a decade of work and dates have evolved. | Do not store an expected reopening date because the ship is open and the programme is ongoing. |
| Specific spaces available | Official visitor material describes multiple spaces but conservation causes temporary restrictions. | Use general visitor value and current-route caveat. |
| Visit duration | Official attraction page suggests 60–90 minutes for Victory, but Ship has no duration field and this does not describe the entire Dockyard. | Mention only in the worksheet; do not map to MuseumSite duration. |
| Hero image/license | Not researched in this phase. | Keep image pending for Step 8.4. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Portsmouth Historic Dockyard, HMS Victory | 1 | https://historicdockyard.co.uk/attractions/hms-victory/ | Current status, conservation limitations, visitor experience, current duration guidance |
| S2 | Royal Navy Museums, HMS Victory Facts | 1 | https://www.royalnavymuseums.org.uk/hms-victory-facts | Completion, reserve period, commission, dimensions, displacement, Trafalgar facts |
| S3 | Royal Navy Museums, conservation announcement and dry-dock centenary | 1 | https://www.royalnavymuseums.org.uk/news/hms-victorys-conservation-announced-victory-commemorates-100-years-dry-dock | 1765 floating, 1922 dry dock, 1928 opening, ongoing commission |
| S4 | Royal Navy Museums, HMS Victory visitor page | 1 | https://www.royalnavymuseums.org.uk/visit-us/portsmouth-historic-dockyard/hms-victory | Official identity and Trafalgar interpretation |
| S5 | Royal Navy Museums, 2025 conservation block-lift report | 1 | https://www.royalnavymuseums.org.uk/news/icon-article-inside-big-repair-archaeological-block-lift-hull-fragment-hms-victory | Current conservation and continuing commission |
| S6 | Royal Navy Museums, teacher highlights | 1 | https://www.royalnavymuseums.org.uk/sites/default/files/2022-09/PHD-Teachers-Highlights-FINAL.pdf | Earlier service and 104-gun first-rate context |
| S7 | Royal Navy, 2026 conservation enclosure update | 2 | https://www.royalnavy.mod.uk/news/2026/january/29/20260129-hms-victory-encased-in-gigantic-tent-as-restoration-project-goes-undercover | Current conservation phase and visitor viewing arrangements |
| S8 | Portsmouth Historic Dockyard, Accessibility | 1 | https://historicdockyard.co.uk/help-and-information/accessibility/ | Physical route constraints and changeable wheelchair access |
| S9 | Wikipedia, HMS Victory | 4, supplementary | https://en.wikipedia.org/wiki/HMS_Victory | Supplemental reader link only |
| S10 | Historic England Archive, HMS Victory record | 3 | https://historicengland.org.uk/images-books/photos/item/JRC01/01/076/035 | 1765 completion and first commission in 1778 |

All sources were checked on 2026-11-20.

## Outstanding editorial questions

- Approve replacing the current broad superlative-led summary with the more visitor-relevant commissioned-and-conservation wording. The official sources still support explaining the “oldest commissioned warship” distinction in deeper copy if desired.
- Approve `RESTORATION` plus `OPEN` as the clearest separation of preservation and visitor state.
- Approve `commissionedYear: 1778` as the first commission, while leaving `decommissionedYear` unset because the ship remains commissioned.
- Decide whether the 60–90 minute official Victory recommendation belongs only in prose/UI later; it must not populate Portsmouth Historic Dockyard's site-wide duration.

## Approval checklist

- [x] Identity, relationship, type, launch year, service context, and preservation state verified.
- [x] Continuing commission is supported and no decommissioning date is proposed.
- [x] Important claims map to official sources.
- [x] Proposed copy is original and visitor-oriented.
- [x] Conservation is distinguished from public closure.
- [x] Access wording does not promise every deck or compartment.
- [x] Editorial wording approved.
- [ ] Image and attribution approved in the later imagery phase.
- [x] Seed implementation approved.
