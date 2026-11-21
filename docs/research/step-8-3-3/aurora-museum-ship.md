# Record research: Aurora Museum Ship

## Record control

- Entity type: MuseumSite
- Canonical slug: `aurora-museum-ship`
- Associated Ship: Aurora
- Research date: 2026-11-20
- Classification: **Ready**

## Existing content assessment

The existing record correctly identifies Aurora's preserved location on the Petrogradskaya Embankment and its association with the ship. It lacks a full description, address, current visitor and accessibility guidance, official links, dated status evidence, and attribution. The name “Aurora Museum Ship” is a useful English catalog label; the official institution describes it as the Central Naval Museum branch on cruiser Aurora. The hero image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Official identity | Branch of the Central Naval Museum of Emperor Peter the Great on cruiser Aurora | High | S1, S2 |
| F2 | Address | Petrogradskaya Embankment 2, Saint Petersburg, Russia | High | S1, S2 |
| F3 | Exhibitions | Official exposition covers ship and crew history, wars, 1917, preservation, and naval medicine | High | S3, S4 |
| F4 | Current public status | Branch publishes current hours; official 2026 exhibition confirms active public programming | High, time-sensitive | S1, S5 |
| F5 | Wheelchair access | Wheelchair users admitted only with a companion and only on the upper deck | High, time-sensitive | S2 |
| F6 | Other current restrictions | No visitor toilet; under-10s cannot enter the machinery/boiler exhibition; visitor capacity is limited | High, time-sensitive | S2 |

## Proposed original English copy

**Summary**

The Central Naval Museum branch aboard the preserved cruiser Aurora on Saint Petersburg's Petrogradskaya Embankment.

**Description**

The Aurora Museum Ship is the Central Naval Museum's branch aboard the preserved cruiser Aurora. Exhibitions connect the vessel's service at Tsushima, in the First World War, during the 1917 revolutionary events, and in the defense of Leningrad with the experience of its crews and the work of preservation.

The museum occupies a historic ship that is also treated as military-unit territory, so admission and movement are governed by specific current rules. Practical restrictions belong in visitor guidance rather than being generalized into a claim that the whole attraction is accessible or inaccessible.

**Visitor information**

The branch currently publishes public opening hours and admission arrangements. Official rules limit the number of visitors, require adults to supervise visitors under 14, exclude children under 10 from the machinery/boiler exhibition, and state that there is no visitor toilet aboard. Check the official branch page and rules immediately before traveling.

**Accessibility information**

The current official rules say visitors using wheelchairs are admitted only with a companion and only to the upper deck. They do not establish step-free access to the full exhibition. Visitors with access requirements should contact the museum or verify the latest rules before travel.

## Proposed seed field values

- `address`: `2 Petrogradskaya Embankment, Saint Petersburg, Russia`
- `visitDurationMinutes`: leave unset
- `openStatus`: `OPEN`
- `statusNote`: `The Aurora branch currently publishes public museum hours, but capacity, age, route, and mobility restrictions apply. Check the official branch page and visitor rules before traveling.`
- `statusSourceUrl`: `https://navalmuseum.ru/filials/cruiser_aurora`
- `statusUpdatedAt`: `2026-11-20`
- `officialWebsite`: `https://eng.navalmuseum.ru/filials/cruiser_aurora`
- `wikipediaUrl`: leave unset; the Ship record carries the supplementary reader link
- Proposed `sourceNotes`: `Museum identity, address, exhibition scope, and current visitor rules were checked against the Central Naval Museum on 2026-11-20. Detailed operational rules were available in Russian and translated conservatively. Editorial summary by Warship Explorer; verify current hours and restrictions before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, checked 2026-11-20. The official branch page lists public opening hours and closures by weekday. The museum also advertises a temporary exhibition aboard Aurora from 1 November through 31 December 2026. Current rules describe active admission and route arrangements.

These sources support public admission on the research date, not unrestricted access to every space. Status should be rechecked within 30 days of launch and after any museum notice.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Museum identity and address | S1, S2 | Populate official address and branch relationship. |
| Exhibition scope | S3, S4 | Describe broad subjects without promising a specific temporary display. |
| Current `OPEN` status | S1, S5 | Store dated status. |
| Wheelchair route | S2 | Use the exact limited rule; do not infer full accessibility. |
| Age, capacity, and toilet restrictions | S2 | Summarize only the planning-relevant points and direct readers to current rules. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| English official name | Official English material uses a branch description rather than the exact catalog label. | Keep `Aurora Museum Ship` as the clear English display name; explain the institutional identity in description. |
| Full step-free route | Official rules limit wheelchair users to the upper deck with a companion. | Do not claim access elsewhere. |
| Current ticket price/hours | Published but time-sensitive. | Link to official site; do not copy into durable seed text. |
| Visit duration | No authoritative stable recommendation established. | Leave unset. |
| Coordinates | Outside scope. | Preserve existing values. |
| Hero image/license | Not researched. | Keep the placeholder for Step 8.4. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Central Naval Museum, Aurora branch (English) | 1 | https://eng.navalmuseum.ru/filials/cruiser_aurora | Branch identity, address, public schedule |
| S2 | Central Naval Museum, branch visitor rules | 1 | https://navalmuseum.ru/filials/cruiser_aurora/rules | Military-unit context, capacity, age, wheelchair, toilet, route restrictions |
| S3 | Central Naval Museum, exposition | 1 | https://navalmuseum.ru/filials/cruiser_aurora/exposition | Exhibition themes |
| S4 | Central Naval Museum, exhibition scheme | 1 | https://eng.navalmuseum.ru/filials/cruiser_aurora/scheme | English exhibition overview |
| S5 | Central Naval Museum, 2026 temporary exhibition | 1 | https://navalmuseum.ru/exhibition?id=364 | Dated evidence of current public programming |

All sources were checked on 2026-11-20.

## Editorial questions

- No material exception remains. Approve retaining the plain-English display name while identifying the official Central Naval Museum branch in description.
- Approve concise accessibility wording that reports the limited upper-deck rule without labeling the whole site either accessible or inaccessible.

## Approval checklist

- [x] Identity, address, Ship association, visitor status, and key restrictions verified.
- [x] Current operational claims use official sources and a research date.
- [x] Accessibility wording distinguishes a documented limitation from broader unknowns.
- [x] No hours, prices, or unsupported duration is embedded in durable copy.
- [x] Proposed copy is original.
- [x] Streamlined editorial approval completed.
- [x] Approved Seed implementation completed.
- [x] Controlled Supabase update and persisted-data verification completed.
- [ ] Image and attribution approved in the later imagery phase.
