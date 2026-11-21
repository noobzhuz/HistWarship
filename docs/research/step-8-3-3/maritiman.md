# Record research: Maritiman

## Record control

- Entity type: MuseumSite
- Canonical slug: `maritiman`
- Associated Ship: HSwMS Småland
- Research date: 2026-11-20
- Classification: **Ready**

## Existing content assessment

The existing record correctly identifies Maritiman as Gothenburg's floating museum and associates it with Småland. Its summary understates the broader collection, which the museum currently describes as ten vessels from different eras and functions. The record lacks a full description, address, visitor planning, accessibility cautions, seasonal status, official links, and attribution. The hero image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Official identity | Floating maritime museum at Packhuskajen in central Gothenburg | High | S1, S2 |
| F2 | Address | Packhusplatsen 12, 411 13 Göteborg, Sweden | High | S2, S3 |
| F3 | Collection | Current official fleet page lists ten historic vessels from different eras and roles, including destroyer Småland and submarine Nordkaparen | High | S1 |
| F4 | Visitor experience | Seasonal programme combines self-guided ship access, audio material, exhibitions, and scheduled guided activities | High, programme-dependent | S4 |
| F5 | Accessibility | Original ships include high thresholds and steep ladders; full wheelchair movement through the ships is not possible; guide dogs are allowed | High, time-sensitive | S2 |
| F6 | Local works | Quay renovation and the West Link project affect the approach and visitor experience | High, time-sensitive | S2 |
| F7 | Current status | Closed for regular visits after the 2026 season; reopening announced for Good Friday, 26 March 2027; off-season group/event bookings possible | High, time-sensitive | S5, S6 |

## Proposed original English copy

**Summary**

A floating museum in central Gothenburg with ten historic vessels, including the destroyer HSwMS Småland and submarine Nordkaparen.

**Description**

Maritiman presents a mixed collection of naval, port, rescue, and working vessels moored at Packhuskajen in central Gothenburg. The fleet ranges from the large Cold War destroyer Småland and submarine Nordkaparen to patrol, fire, repair, ferry, and towing craft, allowing visitors to compare how different maritime jobs shaped the design and daily life of each vessel.

The museum operates a seasonal public programme with self-guided access, exhibitions, audio interpretation, and scheduled activities on selected days. Because the collection retains original shipboard features, routes can include high thresholds, narrow movement, and steep ladders.

**Visitor information**

Maritiman is currently closed for regular visits between seasons and announces reopening on 26 March 2027. Some group, school, and event bookings may remain available off-season, but they should not be treated as general admission. Quay renovation and the West Link construction project can affect the approach. Check the official home, opening-hours, and important-information pages before traveling.

**Accessibility information**

Maritiman states that its entrance, café, and ships are listed in Sweden's TD accessibility database. It also warns that original ships have high thresholds and steep ladders and cannot be navigated throughout by wheelchair; guide dogs are allowed. Visitors who need an alternative approach or have specific access requirements should confirm current arrangements with the museum, especially while quay works continue.

## Proposed seed field values

- `address`: `Packhusplatsen 12, 411 13 Göteborg, Sweden`
- `visitDurationMinutes`: leave unset
- `openStatus`: `TEMPORARILY_CLOSED`
- `statusNote`: `Maritiman is closed for regular visits between seasons and has announced reopening on 26 March 2027. Off-season group bookings may be available, and nearby construction can affect the approach; check current guidance before traveling.`
- `statusSourceUrl`: `https://www.maritiman.se/en/thank-you-a-wonderful-season`
- `statusUpdatedAt`: `2026-11-20`
- `expectedReopenDate`: `2027-03-26`
- `expectedReopenText`: `Regular public visits are announced to resume on Good Friday, 26 March 2027; recheck before travel.`
- `officialWebsite`: `https://www.maritiman.se/en`
- `wikipediaUrl`: leave unset; official sources are sufficient
- Proposed `sourceNotes`: `Museum identity, fleet, address, visitor programme, access limitations, and seasonal status were checked against Maritiman's official pages on 2026-11-20. Editorial summary by Warship Explorer; verify the reopening date, construction approach, and current ship routes before traveling.`

## Current visitor/open status evidence

Proposed status: `TEMPORARILY_CLOSED`, checked 2026-11-20. Maritiman's current notice states that regular public visits have ended for the season and announces reopening on Good Friday, 26 March 2027. The home page separately notes that groups and events can be booked outside the regular season. This is a seasonal public closure, not permanent closure of the institution.

The expected date is operator-supplied and time-sensitive. Recheck before implementation if the review interval becomes long, and again within 30 days before launch.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Floating museum identity and ten-vessel collection | S1 | Use the current official count, not older tourism pages that say nine. |
| Address and central Gothenburg setting | S2, S3 | Populate official address. |
| Seasonal visitor model | S4, S5, S6 | Describe durable programme broadly; store current closure separately. |
| Temporary closure and reopening | S5, S6 | Use `TEMPORARILY_CLOSED` and announced date, not `OPEN`. |
| Wheelchair and ladder limitations | S2 | Report precise limitations without labeling every facility inaccessible. |
| Construction effects | S2 | Put in current visitor/status guidance, not durable identity copy. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Collection count | Maritiman currently says ten; an official city tourism page says nine and appears older. | Use the museum's current ten-vessel count and recheck before launch. |
| Full accessibility by facility | The museum distinguishes entrance/café listings from the physical limits aboard original ships. | Preserve that nuance; do not claim either universal access or universal inaccessibility. |
| Construction completion | Current pages warn of quay and West Link effects without a reliable completion date for visitor planning. | Do not invent a completion date. |
| Visit duration | No reliable museum-wide recommendation was established. | Leave unset. |
| Hours and admission prices | Seasonal and changeable. | Link to current official guidance; do not embed in durable copy. |
| Coordinates | Official page publishes coordinates that differ slightly from the current seed, but coordinate QA is out of scope. | Preserve existing coordinates and flag for the separate coordinate task. |
| Hero image/license | Not researched. | Keep the placeholder for Step 8.4. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Maritiman, fleet | 1 | https://www.maritiman.se/en/fleet | Current ten-vessel collection and vessel roles |
| S2 | Maritiman, Important Information | 1 | https://www.maritiman.se/en/planning-your-visit/important-information | Address, transport, access limitations, guide dogs, construction effects, published coordinates |
| S3 | Maritiman, planning your visit | 1 | https://www.maritiman.se/en/planning-your-visit | Address and practical planning |
| S4 | Maritiman, activities on board | 1 | https://www.maritiman.se/en/activities-board | Seasonal self-guided and guided programme model |
| S5 | Maritiman, season closure notice | 1 | https://www.maritiman.se/en/thank-you-a-wonderful-season | Current closure and announced 2027 reopening |
| S6 | Maritiman, home page | 1 | https://www.maritiman.se/en | Current closed status and off-season group/event availability |
| S7 | Maritiman, opening hours | 1 | https://www.maritiman.se/en/planning-your-visit/opening-hours | 2026 season calendar |

All sources were checked on 2026-11-20.

## Editorial questions

- No material exception remains. Approve using the museum's current ten-vessel count rather than the older nine-vessel figure on a city tourism page.
- Approve `TEMPORARILY_CLOSED` plus the announced 2027-03-26 reopening date, while explaining that off-season group bookings do not equal general opening.
- Approve leaving duration unset and deferring the small coordinate discrepancy to the separate coordinate-QA task.

## Approval checklist

- [x] Identity, address, collection, Ship association, status, and access guidance verified.
- [x] Current seasonal status is separate from durable description.
- [x] Accessibility wording distinguishes known limits from unknown facility details.
- [x] No hours, prices, duration, or construction completion is invented.
- [x] Proposed copy is original and visitor-oriented.
- [x] Streamlined editorial approval completed.
- [x] Approved Seed implementation completed.
- [x] Controlled Supabase update and persisted-data verification completed.
- [ ] Image and attribution approved in the later imagery phase.
