# Record research: Aurora

## Record control

- Entity type: Ship
- Canonical slug: `aurora`
- Associated MuseumSite: Aurora Museum Ship
- Research date: 2026-11-20
- Classification: **Needs Review**

## Existing content assessment

The existing record has the correct identity, protected-cruiser type, 1900 launch year, country, and site association. Its summary cautiously says Aurora is remembered for an “association” with the October Revolution, avoiding an overstated blank-shot narrative. It lacks broader naval service, visitor value, technical context, visitor notes, current status, official links, and attribution. The existing `Pallada class` label conflicts only in terminology—not ship identity—with the Central Naval Museum's `Diana type` wording. The hero image is a placeholder.

## Verified factual findings

| ID | Claim or field | Verified value | Confidence | Source |
| --- | --- | --- | --- | --- |
| F1 | Identity and type | Protected cruiser; official museum calls her the last first-rank cruiser of the Diana type, a group comprising Pallada, Diana, and Aurora | High, terminology decision remains | S1 |
| F2 | Construction dates | Laid down 23 May 1897; launched 11 May 1900; joined/commissioned into the Baltic Fleet in July 1903 | High | S2, S3 |
| F3 | Early service | Sailed with the Second Pacific Squadron and survived the Battle of Tsushima in 1905 | High | S3, S4 |
| F4 | Later service | Served in the First World War; crew participated in the 1917 revolutionary events; later connected with the defense of Leningrad | High | S4, S5 |
| F5 | Museum preservation | Moored at Petrogradskaya Embankment in 1948; museum opened in 1950; became a Central Naval Museum branch in 1956 | High | S4 |
| F6 | Selected current dimensions | 126.8 m length; 16.7 m beam; 5.6 m draft; 5,760 t displacement | High, present-configuration context | S1 |
| F7 | Current public status | Official branch page publishes hours; an official exhibition is scheduled aboard through 31 December 2026 | High, time-sensitive | S6, S7 |
| F8 | Current access | Wheelchair users admitted only with companions and only on the upper deck; no visitor toilet; under-10s cannot enter the machinery/boiler exhibition | High, time-sensitive | S8 |

## Proposed original English copy

**Summary**

A preserved Russian protected cruiser whose long career connects the Battle of Tsushima, two world wars, and the revolutionary events of 1917.

**Overview**

Aurora entered the Baltic Fleet in 1903 as one of three related first-rank protected cruisers. She survived the Battle of Tsushima during the Russo-Japanese War, served in the First World War, and became closely identified with the revolutionary events in Petrograd in 1917. Her later history also includes service and damage during the defense of Leningrad.

Now preserved on the Petrogradskaya Embankment as a branch of the Central Naval Museum, Aurora combines a surviving turn-of-the-century cruiser hull with exhibitions covering naval service, crew life, war, revolution, medicine, and preservation.

**Why Visit**

Aurora lets visitors examine the scale and arrangement of an early twentieth-century protected cruiser while following a career that crossed several political eras. The museum's interpretation places the famous 1917 association alongside Tsushima, the First World War, the defense of Leningrad, and the ship's later preservation. Current rules limit some routes and activities, so no particular machinery space or compartment should be assumed available.

**History**

Laid down in 1897, launched in 1900, and brought into the Baltic Fleet in 1903, Aurora sailed to East Asia with the Second Pacific Squadron and survived the Battle of Tsushima. She later served in the First World War, and members of her crew took part in the revolutionary events of 1917. During the Second World War, her guns and crew contributed to the defense of Leningrad while the ship suffered damage. Aurora was moored on the Petrogradskaya Embankment in 1948, opened as a museum in 1950, and became a branch of the Central Naval Museum in 1956. Major repair and restoration followed in 1984–87.

**Technical information selected**

- Official museum classification: first-rank protected cruiser, Diana type
- Existing English catalog class: Pallada class
- Length: 126.8 m
- Beam: 16.7 m
- Draft: 5.6 m
- Displacement: 5,760 t

The official structure page presents current dimensions and armament. Those figures should not be represented as an unchanged 1903 configuration.

**Visitor notes**

Aurora currently operates as a Central Naval Museum branch with published public hours. Official rules say wheelchair users may visit only with a companion and only on the upper deck; the branch has no visitor toilet. Children under ten are not admitted to the machinery and boiler-room exhibition. Check current hours, exhibitions, and rules before traveling.

## Proposed seed field values

- `className`: editorial decision required; recommendation is retain `Pallada class`
- `commissionedYear`: `1903`
- `decommissionedYear`: leave unset; official material describes continued military-unit status and museum operation rather than a simple conventional date
- `preservationStatus`: `PRESERVED`
- `openStatus`: `OPEN`
- `statusNote`: `Aurora currently publishes public museum hours, but visitor rules restrict some routes and activities. Check the official branch page and current rules before traveling.`
- `statusSourceUrl`: `https://navalmuseum.ru/filials/cruiser_aurora`
- `statusUpdatedAt`: `2026-11-20`
- `officialWebsite`: `https://eng.navalmuseum.ru/filials/cruiser_aurora`
- `wikipediaUrl`: `https://en.wikipedia.org/wiki/Russian_cruiser_Aurora` (supplementary only)
- Proposed `sourceNotes`: `History, milestones, dimensions, exhibitions, and current visitor rules were checked against the Central Naval Museum on 2026-11-20. The museum uses “Diana type” for the three-ship group commonly called the Pallada class in English. Editorial summary by Warship Explorer; verify current hours and route restrictions before traveling.`

## Current visitor/open status evidence

Proposed status: `OPEN`, checked 2026-11-20. The official branch page publishes current admission hours, and the Central Naval Museum lists an exhibition aboard Aurora running from 1 November through 31 December 2026. The visitor rules updated under a 29 December 2025 order describe active admission limits and routes.

The ship is also described as territory of an active military unit. That administrative fact does not negate public museum admission, but it explains the stricter visitor rules and is a reason not to infer a conventional decommissioning year from secondary sources.

## Source-to-claim mapping

| Consequential claim | Source IDs | Decision |
| --- | --- | --- |
| Class/type identity | S1 | Review whether English UI retains `Pallada class`; document official `Diana type` terminology. |
| Launch and 1903 fleet entry | S2, S3 | Populate launch/commission years. |
| Tsushima, world wars, and 1917 | S3, S4, S5 | Use broad verified chronology; avoid the contested causal blank-shot story. |
| Museum milestones | S4 | Include 1948 mooring, 1950 museum, and 1956 branch status. |
| Current `OPEN` status | S6, S7 | Store dated open status. |
| Visitor restrictions | S8 | Put concise practical limits on the site/visitor record; do not generalize. |

## Unknown, conflicting, or intentionally omitted information

| Field or issue | Research outcome | Recommendation |
| --- | --- | --- |
| `Pallada class` vs `Diana type` | Both identify the same three related cruisers; the official Russian museum uses `Diana type`, while `Pallada class` is standard English terminology. | Retain `Pallada class` for catalog continuity and explain the official terminology in source notes, subject to review. |
| Blank shot in 1917 | Museum sources connect Aurora and her crew with the revolutionary events, but popular causal claims about a shot signaling the Winter Palace assault are disputed. | Do not state that the shot caused or directly initiated the assault. |
| Decommissioning year | Official pages emphasize military-unit territory and museum status; secondary timelines use different administrative endpoints. | Leave unset. |
| Specifications over time | The structure page gives present dimensions and current armament, not necessarily original 1903 configuration. | Label values as current/preserved context and omit armament from seed until configuration is explicit. |
| Route availability | Rules identify some restrictions, but daily availability can change. | Do not promise the machinery/boiler exhibition or any compartment. |
| Hero image/license | Not researched. | Keep the placeholder for Step 8.4. |

## Source inventory

| ID | Publisher / source | Tier | Exact URL | Used for |
| --- | --- | --- | --- | --- |
| S1 | Central Naval Museum, ship structure | 1 | https://navalmuseum.ru/filials/cruiser_aurora/structure | Official type terminology, current dimensions and armament context |
| S2 | Central Naval Museum, launch anniversary | 1 | https://navalmuseum.ru/news?id=1546 | Lay-down, launch, and 1903 fleet-entry dates |
| S3 | Central Naval Museum, milestones | 1 | https://eng.navalmuseum.ru/filials/cruiser_aurora/vehi | Commission, Tsushima, and chronology |
| S4 | Central Naval Museum, history | 1 | https://eng.navalmuseum.ru/filials/cruiser_aurora/history | Service, Leningrad, mooring, museum, branch, restoration |
| S5 | Central Naval Museum, Russian milestones | 1 | https://navalmuseum.ru/filials/cruiser_aurora/vehi | 1917 participation and source-language chronology |
| S6 | Central Naval Museum, Aurora branch | 1 | https://navalmuseum.ru/filials/cruiser_aurora | Address and current public schedule |
| S7 | Central Naval Museum, current exhibition | 1 | https://navalmuseum.ru/exhibition?id=364 | Dated 2026 exhibition aboard Aurora |
| S8 | Central Naval Museum, branch visitor rules | 1 | https://navalmuseum.ru/filials/cruiser_aurora/rules | Current capacity, age, wheelchair-route, and toilet restrictions |
| S9 | Central Naval Museum, exposition | 1 | https://navalmuseum.ru/filials/cruiser_aurora/exposition | Exhibition subjects and visitor value |
| S10 | Wikipedia, Russian cruiser Aurora | 4, supplementary | https://en.wikipedia.org/wiki/Russian_cruiser_Aurora | Supplementary reader link only |

All sources were checked on 2026-11-20.

## Editorial questions

- **Required review:** approve retaining `Pallada class` in the English catalog while recording that the official museum uses `Diana type`.
- Approve the cautious 1917 wording, which treats Aurora as a participant and symbol without presenting the disputed blank-shot story as a direct trigger.
- Approve leaving `decommissionedYear` unset because the official museum describes ongoing military-unit status and no single authoritative conventional date was established.

## Approval checklist

- [x] Identity, relationship, type, dates, service, preservation, and status researched.
- [x] Important claims map to official sources.
- [x] Proposed copy is original and visitor-oriented.
- [x] Current access is dated and source-qualified.
- [x] Contested revolutionary wording is avoided.
- [x] Class/type terminology decision approved: retain `Pallada class` and explain the official `Diana type` terminology in `sourceNotes`.
- [x] Streamlined editorial approval completed.
- [x] Approved Seed implementation completed.
- [x] Controlled Supabase update and persisted-data verification completed.
- [ ] Image and attribution approved in the later imagery phase.
