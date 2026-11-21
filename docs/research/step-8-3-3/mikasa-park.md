# Record research: Mikasa Park

## Record control

- Entity type: MuseumSite
- Canonical slug: `mikasa-park`
- Associated Ship: Mikasa
- Research date: 2026-11-20
- Classification: **Ready**

## Existing content assessment

The existing record correctly identifies the Yokosuka waterfront park and its relationship to Mikasa. It lacks an address, description, visitor-planning guidance, accessibility context, current construction caveat, official links, dated status evidence, and attribution. The summary describes the park as “built around” Mikasa; the relationship is better expressed as a public park containing the fixed memorial ship and serving as a departure area for Sarushima. The hero image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Official identity | Mikasa Park, a Yokosuka city park containing the Memorial Ship Mikasa | High | S1 |
| F2 | Address | 82 Inaoka-cho, Yokosuka, Kanagawa 238-0003, Japan | High | S1 |
| F3 | Other site context | Includes a statue of Tōgō Heihachirō and serves as an access point for Sarushima | High | S1 |
| F4 | Current park status | City page continues to publish opening hours while redevelopment is underway | High, time-sensitive | S1, S2 |
| F5 | Construction effects | Some areas may be restricted; construction vehicles operate; the entrance route changed in November 2026 | High, time-sensitive | S2 |
| F6 | Mikasa admission | The ship has separate official visitor hours and admission guidance | High, time-sensitive | S3 |
| F7 | Accessibility evidence | Mikasa's FAQ documents a ramp to the ship's middle deck and stairs above; an accessible toilet is identified at the park entrance | High, time-sensitive | S4 |

## Proposed original English copy

**Summary**

A Yokosuka waterfront park containing the preserved battleship Mikasa and serving as a gateway to Sarushima.

**Description**

Mikasa Park is a municipal waterfront space in central Yokosuka. Its principal heritage attraction is the fixed Memorial Ship Mikasa, preserved on the shore near a statue of Admiral Tōgō Heihachirō. The park also connects with boat access to Sarushima and places the ship within the modern naval city where she returned after completion in Britain.

The city is redeveloping parts of the park for a planned 2027 renewal. The park and ship remain separately managed visitor destinations, so current construction routes, park access, and ship admission should be checked independently.

**Visitor information**

Yokosuka City currently lists daily park hours, but active redevelopment restricts some areas and has changed the entrance route. Mikasa operates its own admission schedule and annual closing dates. Check both the city construction update and the ship's official visitor guide before traveling; do not assume that all park facilities or event areas are available during the work.

**Accessibility information**

Official ship guidance says wheelchair users can reach Mikasa's middle deck by ramp, while higher levels require stairs. It also identifies an accessible toilet at the park entrance. Construction may alter approaches, so visitors with mobility requirements should confirm the current route. No broader claim about every park area is proposed.

## Proposed seed field values

- `address`: `82 Inaoka-cho, Yokosuka, Kanagawa 238-0003, Japan`
- `visitDurationMinutes`: leave unset
- `openStatus`: `OPEN`
- `statusNote`: `Mikasa Park remains open during redevelopment, but some areas are restricted and the entrance route changed in November 2026. Check Yokosuka City's renewal update and Mikasa's separate visitor guidance before traveling.`
- `statusSourceUrl`: `https://www.city.yokosuka.kanagawa.jp/5560/park/renewal.html`
- `statusUpdatedAt`: `2026-11-20`
- `officialWebsite`: `https://www.city.yokosuka.kanagawa.jp/5560/sisetu/fc00000436.html`
- `wikipediaUrl`: leave unset; no supplementary link is necessary
- Proposed `sourceNotes`: `Park identity, address, hours, and redevelopment effects were checked against Yokosuka City pages, including the 2026-11-19 progress update. Ship admission and access guidance were checked against the Mikasa Preservation Society on 2026-11-20. Editorial summary by Warship Explorer; verify construction routes before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, checked 2026-11-20. Yokosuka City's facility page continues to publish park opening hours during redevelopment. The city's progress page states that work can restrict parts of the park and that the entrance route changed in November 2026; it does not announce full closure. The same week, the Mikasa Preservation Society continued to publish normal ship admission.

This is a qualified open status. It does not mean every event area, path, parking facility, or construction-adjacent part of the park is available.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Address and park identity | S1 | Populate the city-published park address. |
| Relationship to Mikasa and Sarushima | S1 | Include in durable description. |
| `OPEN` during redevelopment | S1, S2 | Store dated `OPEN` with explicit partial-restriction caveat. |
| Changed entrance and construction effects | S2 | Put in status and visitor notes; do not imply full closure. |
| Ship schedule is separate | S3 | Direct visitors to both sources. |
| Accessibility limits | S4 | State only the documented ship route and park-entrance toilet. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| Renewal completion | City material targets a 2027 reopening/renewal, with month wording varying between planning documents. | Do not store `expectedReopenDate`; the park is already open and the construction schedule may change. |
| Park-wide step-free route | The ship FAQ documents the ship approach and accessible toilet, not every park route during construction. | Use limited guidance; do not claim complete accessibility. |
| Ship street number | Mikasa's FAQ uses 82-19 Inaoka-cho, while the city park record uses 82 Inaoka-cho. | Use the city address for the MuseumSite; retain the ship-specific address only in sources. |
| Parking | City material and the ship FAQ describe different parking contexts and construction may affect facilities. | Direct visitors to current city guidance rather than seed durable parking claims. |
| Visit duration | No reliable site-wide recommendation was established. | Leave unset. |
| Coordinates | Outside this phase. | Preserve the existing coordinates. |
| Hero image/license | Not researched. | Keep the placeholder for Step 8.4. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Yokosuka City, Mikasa Park | 1 | https://www.city.yokosuka.kanagawa.jp/5560/sisetu/fc00000436.html | Identity, address, hours, Mikasa and Sarushima relationships, redevelopment notice |
| S2 | Yokosuka City, renewal progress | 1 | https://www.city.yokosuka.kanagawa.jp/5560/park/renewal.html | Current partial restrictions, changed entrance, construction schedule |
| S3 | Mikasa Preservation Society, Guide to Visitors | 1 | https://kinenkan-mikasa.or.jp/en/visitors.html | Separate current ship admission and annual closing dates |
| S4 | Mikasa Preservation Society, FAQ | 1 | https://kinenkan-mikasa.or.jp/qa.html | Ship address, ramp/stair access, accessible toilet |

All sources were checked on 2026-11-20. The latest city construction entry was dated 2026-11-19.

## Editorial questions

- No material exception remains. Approve `OPEN` with the construction caveat rather than `TEMPORARILY_CLOSED`, because the city continues to list hours and describes only partial restrictions.
- Approve using the municipal park address rather than the ship's more specific street number.

## Approval checklist

- [x] Identity, address, relationship, and current status verified.
- [x] Construction effects are dated and source-qualified.
- [x] Visitor and accessibility guidance distinguishes park and ship responsibilities.
- [x] No hours, prices, duration, or completion date is hard-coded into durable copy.
- [x] Unsupported values remain unset.
- [x] Streamlined editorial approval completed.
- [x] Approved Seed implementation completed.
- [x] Controlled Supabase update and persisted-data verification completed.
- [ ] Image and attribution approved in the later imagery phase.
