# Record research: Mikasa

## Record control

- Entity type: Ship
- Canonical slug: `mikasa`
- Associated MuseumSite: Mikasa Park
- Research date: 2026-11-20
- Classification: **Ready**

## Existing content assessment

The existing record has the correct identity, pre-dreadnought type, 1900 launch year, country, and site association. Its short summary correctly connects Mikasa with Admiral Tōgō and the Battle of Tsushima, but “rare surviving pre-dreadnought” is imprecise and the record lacks the content required for launch: overview, visitor value, history, selected specifications, visitor notes, current status, official links, and attribution. The hero image remains a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Identity and type | Japanese pre-dreadnought battleship built by Vickers in Britain | High | S1, S2 |
| F2 | Construction dates | Laid down 24 January 1899; launched 8 November 1900; commissioned 1 March 1902 | High | S1 |
| F3 | Flagship role | Assigned as flagship of the Combined Fleet in December 1903 | High | S1, S2 |
| F4 | Russo-Japanese War | Fought as Admiral Tōgō's flagship at the Battle of the Yellow Sea and Battle of Tsushima | High | S2, S3 |
| F5 | Preservation | Retained as a memorial after the Washington Naval Treaty; placed at the present Yokosuka site in the 1920s; restored and reopened in 1961 | High | S2, S3 |
| F6 | Selected specifications | 15,140 t standard displacement; 122 m length; 23.2 m beam; 18 kt; four 12-inch and fourteen 6-inch guns; complement 860 | High | S1, S4 |
| F7 | Current public status | Official visitor page publishes normal hours and closes only 28–31 December | High, time-sensitive | S5 |
| F8 | Current access | Wheelchairs may use a ramp to the middle deck; higher levels require stairs; loan wheelchairs and an accessible toilet near the park entrance are documented | High, time-sensitive | S6 |

## Proposed original English copy

**Summary**

A British-built Japanese pre-dreadnought preserved at Yokosuka after serving as Admiral Tōgō's flagship at the Battle of Tsushima.

**Overview**

Mikasa was built by Vickers in Britain and commissioned into Japanese service in 1902. As flagship of the Combined Fleet, she became closely associated with Admiral Tōgō Heihachirō and Japan's naval campaign in the Russo-Japanese War, including the decisive Battle of Tsushima in May 1905.

Preserved at Yokosuka as a fixed memorial ship, Mikasa offers a surviving example of the battleships that immediately preceded HMS Dreadnought. Her layout and weapon arrangement help explain how capital ships were designed and operated at the beginning of the twentieth century.

**Why Visit**

Mikasa makes the scale and organization of a pre-dreadnought tangible: heavy guns, secondary batteries, command functions, and crew spaces were concentrated in a comparatively compact hull. Current museum interpretation connects that technology with the people and decisions of the Russo-Japanese War. Routes vary by mobility and operating conditions, so no particular room or upper level should be assumed available without checking current guidance.

**History**

Laid down in 1899, launched in 1900, and commissioned at Vickers in March 1902, Mikasa reached Japan as the newest of the country's six British-built battleships. She became Combined Fleet flagship in December 1903 and fought in the Russo-Japanese War, including the Battles of the Yellow Sea and Tsushima. After the war she was sunk by an accidental magazine explosion at Sasebo, later raised, repaired, and returned to service. Naval-limitation requirements eventually ended her active career, but an agreement allowed preservation as a memorial. Fixed at Yokosuka in the 1920s, she later deteriorated and was restored through a preservation campaign completed in 1961.

**Technical information selected**

- Builder: Vickers, Britain
- Standard displacement: 15,140 t
- Length: 122 m
- Beam: 23.2 m
- Maximum speed: 18 knots
- Main battery: four 12-inch guns
- Secondary battery: fourteen 6-inch guns
- Complement: 860

These are official historic specifications and do not imply that every original system survives in operating condition.

**Visitor notes**

The official visitor guide currently lists regular public hours, with annual closing dates from 28 to 31 December. The official FAQ says a ramp provides wheelchair access to the middle deck, while higher levels use stairs. Current routes, demonstrations, and interpreted spaces can change; consult the museum's visitor guide and FAQ before traveling.

## Proposed seed field values

- `commissionedYear`: `1902`
- `decommissionedYear`: leave unset pending an authoritative single-date definition
- `preservationStatus`: `PRESERVED`
- `openStatus`: `OPEN`
- `statusNote`: `Mikasa currently publishes regular visitor hours. Routes and access to upper levels can vary, and the museum closes from 28 to 31 December; check the official visitor guide before traveling.`
- `statusSourceUrl`: `https://kinenkan-mikasa.or.jp/en/visitors.html`
- `statusUpdatedAt`: `2026-11-20`
- `officialWebsite`: `https://kinenkan-mikasa.or.jp/en/`
- `wikipediaUrl`: `https://en.wikipedia.org/wiki/Japanese_battleship_Mikasa` (supplementary only)
- Proposed `sourceNotes`: `Construction dates, history, and specifications were checked against the Mikasa Preservation Society. Current visitor and access guidance was reviewed on its official visitor and FAQ pages on 2026-11-20. Editorial summary by Warship Explorer; verify current routes before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, checked 2026-11-20. The official English visitor page gives seasonal daily hours and states that the ship closes from 28 to 31 December. The official FAQ describes self-guided admission and current access arrangements. This supports ordinary public admission, but not a guarantee that a specific space, exhibit, or upper deck will be available.

Mikasa Park is under redevelopment, with a changed approach route and some restricted park areas. That work is handled on the associated MuseumSite record; the preservation society continues to advertise ship admission.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| 1900 launch and 1902 commission | S1 | Populate existing year fields using official exact dates. |
| Tōgō flagship and Tsushima | S1, S2, S3 | Preserve as the historical center of the record without a promotional superlative. |
| Memorial preservation and 1961 restoration | S2, S3 | Use concise preservation history. |
| Selected specifications | S1, S4 | Use official values; omit exhaustive weapon details. |
| Current `OPEN` status | S5, S6 | Store dated status with route caveat. |
| Mobility limitations | S6 | State ramp-to-middle-deck and stairs-to-higher-levels facts; do not label the whole ship accessible or inaccessible. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Class name | Official pages identify Mikasa as an individual battleship rather than using a class label. | Retain existing `Mikasa class` for catalog continuity; type is the more useful visitor-facing classification. |
| Decommissioning year | Sources describe removal under naval-limitation arrangements and preservation, but a single year can represent different administrative events. | Leave `decommissionedYear` unset rather than force an ambiguous date. |
| “Oldest surviving steel battleship” and “three great memorial ships” | The preservation society uses these promotional formulations, but the catalog does not need them. | Omit; the verified design era and survival already explain visitor value. |
| Exact spaces open | The FAQ names spaces on its current route. | Do not promise named rooms in durable copy. |
| Visit duration | The FAQ suggests roughly 30–60 minutes, with more time for interactive exhibits. | Do not map a ship estimate to the site-wide duration field. |
| Hero image/license | Not researched in this phase. | Keep the placeholder for Step 8.4. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Mikasa Preservation Society, Build of Mikasa | 1 | https://kinenkan-mikasa.or.jp/en/mikasa/index.html | Exact dates, builder, specifications, flagship role |
| S2 | Mikasa Preservation Society, Mikasa history | 1 | https://www.kinenkan-mikasa.or.jp/mikasa/ | Service, treaty, preservation, restoration context |
| S3 | Mikasa Preservation Society, English visitor leaflet | 1 | https://www.kinenkan-mikasa.or.jp/raikan/documents/2023.01.03.100602.pdf | Career milestones and restoration completion |
| S4 | Mikasa Preservation Society, equipment/specifications | 1 | https://kinenkan-mikasa.or.jp/kids/mikasa/sobi.html | Technical values |
| S5 | Mikasa Preservation Society, Guide to Visitors | 1 | https://kinenkan-mikasa.or.jp/en/visitors.html | Current hours, annual closing dates |
| S6 | Mikasa Preservation Society, FAQ | 1 | https://kinenkan-mikasa.or.jp/qa.html | Current route, language, wheelchair, stairs, visitor facilities |
| S7 | Wikipedia, Japanese battleship Mikasa | 4, supplementary | https://en.wikipedia.org/wiki/Japanese_battleship_Mikasa | Supplementary reader link only |

All sources were checked on 2026-11-20.

## Editorial questions

- No material factual exception remains. Approve replacing the vague “rare surviving pre-dreadnought” wording with the precise British-built, Tsushima-flagship summary.
- Approve leaving `decommissionedYear` unset because the surviving official material describes several administrative and preservation milestones rather than one unambiguous date.

## Approval checklist

- [x] Identity, relationship, type, launch, commission, service, and preservation context verified.
- [x] Important claims map to official sources.
- [x] Proposed copy is original and visitor-oriented.
- [x] Current status is dated and source-qualified.
- [x] Access wording avoids promising a specific room or deck.
- [x] Unsupported values remain unset.
- [x] Streamlined editorial approval completed.
- [x] Approved Seed implementation completed.
- [x] Controlled Supabase update and persisted-data verification completed.
- [ ] Image and attribution approved in the later imagery phase.
