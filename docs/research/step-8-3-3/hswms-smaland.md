# Record research: HSwMS Småland

## Record control

- Entity type: Ship
- Canonical slug: `hswms-smaland`
- Associated MuseumSite: Maritiman
- Research date: 2026-11-20
- Classification: **Ready**

## Existing content assessment

The existing record has the correct English catalog identity, Halland-class destroyer type, 1952 launch year, country, and Maritiman association. Its summary is accurate but generic. It lacks overview, specific visitor value, history, technical context, visitor notes, current seasonal status, official links, and attribution. The checked-in UTF-8 spelling `HSwMS Småland` is correct; Maritiman's own English page labels the vessel `HMS Småland (J19)`. The hero image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Identity | Halland-class Swedish destroyer, pennant J19 | High | S1, S2 |
| F2 | Construction and service dates | Built at Eriksbergs Mekaniska Verkstad in Gothenburg in 1952; handed to the Swedish Navy in 1956; retired in 1979 | High | S1 |
| F3 | Cold War context | Halland-class destroyers combined automatic guns, anti-submarine weapons, and early surface-to-surface missile capability | High | S2, S3 |
| F4 | Selected specifications | 121.6 m length; 12.1 m beam; 4.24 m draft; 3,344 t displacement; 58,000 hp; 37 kt; peacetime crew 272 | High | S1 |
| F5 | Preservation and collection | Preserved at Maritiman and treated with submarine Nordkaparen as a nationally significant Swedish military-heritage attraction | High | S4, S5 |
| F6 | Current public status | Maritiman is closed for regular visits after the 2026 season and announces reopening on Good Friday, 26 March 2027; group/event bookings remain possible off-season | High, time-sensitive | S6, S7 |
| F7 | Physical access | Historic vessels have high thresholds, steep ladders, and routes that cannot be navigated throughout by wheelchair | High, time-sensitive | S8 |

## Proposed original English copy

**Summary**

A preserved Halland-class Cold War destroyer built in Gothenburg, showing how Sweden combined guns, sensors, anti-submarine weapons, and early naval missiles in one surface combatant.

**Overview**

HSwMS Småland is a Halland-class destroyer built at Gothenburg's Eriksbergs yard and delivered to the Swedish Navy in 1956. Designed for Sweden's Cold War defense, the class brought heavy automatic gun armament together with anti-submarine systems and an early surface-to-surface missile capability.

Preserved at Maritiman in her home city, Småland is the largest naval vessel in the museum's mixed floating collection. Her surviving hull and equipment provide a direct comparison with the smaller submarine, patrol craft, and working harbor vessels displayed nearby.

**Why Visit**

Småland makes the density of a Cold War destroyer visible: propulsion, weapons, sensors, command functions, and crew accommodation all had to fit into a fast, relatively narrow hull. At Maritiman, the ship can also be compared with a submarine and civilian working vessels, helping casual visitors understand how different maritime roles shaped each design. Historic ladders and thresholds limit movement, and no particular interior route should be promised outside the museum's current season guidance.

**History**

Built at Eriksbergs Mekaniska Verkstad in Gothenburg in 1952, Småland was handed over to the Swedish Navy in 1956. She and her sister Halland represented Sweden's most capable destroyer design of the Cold War, combining automatic artillery, anti-submarine weapons, and guided-missile capability. Småland retired from service in 1979 and is now preserved at Maritiman as part of Gothenburg's floating maritime collection.

**Technical information selected**

- Pennant number: J19
- Length: 121.6 m
- Beam: 12.1 m
- Draft: 4.24 m
- Displacement: 3,344 t
- Engine power: 58,000 hp
- Maximum speed: 37 knots
- Peacetime complement: 272

The complement is explicitly a peacetime figure. Weapon details should be added only with clear configuration context because equipment changed during the class's service.

**Visitor notes**

Maritiman is currently closed for regular visits between seasons and has announced reopening on 26 March 2027. Off-season group or event bookings do not constitute ordinary public opening. The museum warns that its historic ships contain high thresholds and steep ladders and cannot be navigated throughout by wheelchair. Check the current season calendar and access guidance before traveling.

## Proposed seed field values

- `hullNumber`: `J19`
- `commissionedYear`: `1956` (official source says handed over to the Swedish Navy)
- `decommissionedYear`: `1979` (official source says retired from service)
- `preservationStatus`: `PRESERVED`
- `openStatus`: `TEMPORARILY_CLOSED`
- `statusNote`: `Maritiman is closed for regular visits between seasons and has announced reopening on 26 March 2027. Off-season group bookings may be available; verify the current calendar before traveling.`
- `statusSourceUrl`: `https://www.maritiman.se/en/thank-you-a-wonderful-season`
- `statusUpdatedAt`: `2026-11-20`
- `expectedReopenDate`: `2027-03-26`
- `expectedReopenText`: `Regular public visits are announced to resume on Good Friday, 26 March 2027; recheck before travel.`
- `officialWebsite`: `https://www.maritiman.se/en/fleet/destroyer-smaland`
- `wikipediaUrl`: `https://en.wikipedia.org/wiki/HSwMS_Sm%C3%A5land_(J19)` (supplementary only)
- Proposed `sourceNotes`: `Identity, service dates, and specifications were checked against Maritiman, with Cold War weapons context cross-checked against Swedish military-heritage material. Seasonal status and access guidance were reviewed on 2026-11-20. Editorial summary by Warship Explorer; verify the reopening date and current route before traveling.`

## Current visitor/open status evidence

Proposed status: `TEMPORARILY_CLOSED`, checked 2026-11-20. Maritiman's current public notice says the regular 2026 season has ended and the museum will reopen on Good Friday, 26 March 2027. The museum continues to accept some group and event bookings outside the ordinary season, but that does not support `OPEN` for drop-in public visits.

The expected date is an operator announcement, not a guarantee. Recheck it before implementation if approval is delayed and again within 30 days of launch.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Halland class and J19 identity | S1, S2 | Retain current class and add pennant number. |
| 1952 build, 1956 handover, 1979 retirement | S1 | Populate existing date fields with official wording context. |
| Missile-era significance | S2, S3 | Explain capability without repeating an unqualified promotional “world first.” |
| Selected specifications | S1 | Use official museum values and peacetime complement label. |
| Preservation at Maritiman | S4, S5 | Connect ship to the mixed collection. |
| Seasonal closure and reopening | S6, S7 | Store temporary closure separately from preservation status. |
| Physical access constraints | S8 | Use in visitor notes without declaring all facilities inaccessible. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| `HSwMS` vs `HMS` prefix | Maritiman uses `HMS Småland`; the existing English catalog uses `HSwMS Småland` to distinguish Swedish ships internationally. | Preserve the current catalog name and note the official-page form only in research/source context. |
| “World's first destroyer with sea-to-sea missiles” | Maritiman makes the claim; Swedish military-heritage material supports early Western surface-to-surface missile significance but frames it differently. | Use “early naval missile capability,” not the superlative. |
| Launch vs build year | Official page says built in 1952; the seed field is `launched`. | Retain existing `launched: 1952`; do not invent an exact launch date. |
| Weapon configuration | Museum and heritage sources describe class capabilities, but fit changed over time. | Keep technical values to stable dimensions/performance unless a configuration label is added in copy. |
| Exact public route | Varies by season and programme. | Do not promise named compartments. |
| Hero image/license | Not researched. | Keep the placeholder for Step 8.4. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Maritiman, Destroyer Småland | 1 | https://www.maritiman.se/en/fleet/destroyer-smaland | Identity, dates, specifications, museum context |
| S2 | Swedish National Military Museums, Swedish Navy heritage appendix | 2 | https://sfhm.se/wp-content/uploads/2023/04/Bilaga-4-Marinen.pdf | Halland-class and missile context |
| S3 | Swedish National Military Museums, military traditions reference | 2 | https://sfhm.se/wp-content/uploads/2023/01/SFHM_Forsvarets_traditioner_original_2022-03-30.pdf | Cold War weapons and class context |
| S4 | Maritiman, fleet | 1 | https://www.maritiman.se/en/fleet | Collection relationship and current ten-vessel description |
| S5 | Maritiman, Swedish Military Heritage | 1 | https://www.maritiman.se/en/maritime-cultural-heritage/smha-swedish-military-heritage | National-interest preservation context |
| S6 | Maritiman, season closure notice | 1 | https://www.maritiman.se/en/thank-you-a-wonderful-season | Current closure and announced reopening date |
| S7 | Maritiman, home page | 1 | https://www.maritiman.se/en | Current closed-season status and off-season bookings |
| S8 | Maritiman, Important Information | 1 | https://www.maritiman.se/en/planning-your-visit/important-information | Thresholds, ladders, wheelchair limitation, guide dogs, construction effects |
| S9 | Wikipedia, HSwMS Småland | 4, supplementary | https://en.wikipedia.org/wiki/HSwMS_Sm%C3%A5land_(J19) | Supplementary reader link only |

All sources were checked on 2026-11-20.

## Editorial questions

- No material exception remains. Approve keeping the internationally disambiguated catalog name `HSwMS Småland` while the source inventory preserves Maritiman's `HMS Småland` form.
- Approve the cautious missile-era wording instead of the museum's unqualified world-first formulation.
- Approve `TEMPORARILY_CLOSED` plus the announced 2027-03-26 reopening date for regular public visits.

## Approval checklist

- [x] Identity, association, dates, technical facts, preservation, and status verified.
- [x] Important claims map to official or institutional sources.
- [x] Proposed copy is original and visitor-oriented.
- [x] Seasonal closure is distinguished from off-season group bookings.
- [x] Access wording does not promise a route or generalize beyond official guidance.
- [x] Encoding and catalog-name handling are explicit.
- [x] Streamlined editorial approval completed.
- [x] Approved Seed implementation completed.
- [x] Controlled Supabase update and persisted-data verification completed.
- [ ] Image and attribution approved in the later imagery phase.
