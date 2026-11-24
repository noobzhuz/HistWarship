# Batch 4 recommendations

Status: selection recommendation only; no payload, allowlist, deterministic IDs, or database authorization

Research date: 2026-11-24

## Recommended 19 Ships

| Rank | Ship | Country | MuseumSite | Rationale | Remaining gate |
| ---: | --- | --- | --- | --- | --- |
| 1 | HMCS Haida | Canada | HMCS Haida NHS | Direct Parks Canada evidence; first Canadian destination | Refresh seasonal status and entrance coordinate. |
| 2 | HMCS Onondaga | Canada | Pointe-au-Père Maritime Historic Site | Strong interpreted submarine destination | Prefer direct operator status evidence. |
| 3 | USS Olympia | United States | Independence Seaport Museum | Distinct late-19th-century cruiser | Final coordinate and Basic copy. |
| 4 | USS Becuna | United States | Independence Seaport Museum | Shared-site efficiency | Keep status independent from Olympia. |
| 5 | Corbeta ARA Uruguay | Argentina | ARA Uruguay Museum Ship | Authentic historic corvette/training ship | Keep marker distinct from nearby Sarmiento. |
| 6 | Submarino O'Brien | Chile | Museo Submarino O'Brien | Verified timed onboard visits; new Chilean city | Entrance coordinate/status refresh. |
| 7 | Vesikko | Finland | Military Museum at Suomenlinna | First Finland record; distinctive coastal submarine | Preserve seasonal-closure semantics. |
| 8 | EML Lembit | Estonia | Seaplane Harbour | First Estonia record; strong national museum | Final entrance coordinate. |
| 9 | M52 Sūduvis | Lithuania | M52 Sūduvis Museum Ship | First Lithuania record; mine-warfare coverage | Verify official street address. |
| 10 | HNoMS Narvik | Norway | Royal Norwegian Navy Museum | First Norway record; Cold War surface ship | Keep `UNKNOWN` until boarding is confirmed. |
| 11 | Enrico Toti | Italy | Museo Scienza Milano | First Italy record; strong visitor evidence | Preserve reservation/access restrictions. |
| 12 | Nazario Sauro | Italy | Galata Museo del Mare | Adds Genoa and an in-water submarine | Final berth coordinate. |
| 13 | NRP Barracuda | Portugal | Cacilhas Naval Museum Centre | First Portugal record; shared site | Separate submarine route from site operation. |
| 14 | D. Fernando II e Glória | Portugal | Cacilhas Naval Museum Centre | Authentic restored sailing warship | Preserve restoration context. |
| 15 | Flore | France | Flore Submarine Museum | Strong operator evidence | Status/entrance refresh. |
| 16 | HTMS Prasae | Thailand | HTMS Prasae Memorial | Adds Thai regional coverage and a frigate | Do not promise interior access. |
| 17 | TCG Gayret | Turkey | İzmit Museum Ships | First Turkish destination; destroyer coverage | Final waterfront coordinate. |
| 18 | TCG Hızırreis | Turkey | İzmit Museum Ships | Shared-site submarine | Independently verify route/status. |
| 19 | HMAS Whyalla | Australia | Whyalla Maritime Museum | South Australian geography and corvette context | Refresh tour schedule. |

If every gate passes, a future planner would be expected to propose 16 MuseumSite inserts and 19 Ship inserts, with zero updates and deletes. That forecast is not a dry-run result or insertion authorization.

## Why this group

- Twelve countries, including ten with no published Ship.
- Strong official or institutional evidence and manageable exceptions.
- Three shared-site groups reduce 19 Ships to 16 site records.
- Cruiser, destroyer, frigate, corvette, minehunter, sailing frigate, and submarine coverage.
- Geographic value takes precedence over adding more similar U.S. ships.

## Eligible candidates deferred

| Candidate | Reason |
| --- | --- |
| USS Slater | Strong, but U.S. coverage is already dense. |
| USS Cod | Strong; deferred for the same geographic-balance reason. |
| Argonaute | Strong current evidence, but France is already represented and Flore offers comparable readiness. |
| P-913 Zeta | Current evidence improved, but Batch 4 is already submarine-heavy. |
| Ouessant | Resolve canonical prefix and final operator details in an Asian-focused batch. |
| PNS Hangor | Strong official evidence; defer to keep the proposed batch at 19. |

## Not eligible for this batch

- BAE Abdón Calderón, Changzheng 1, SAS Durban — material evidence gaps.
- Olympias — modern replica.
- Drazki — PRD-excluded small torpedo boat.

## Required next phase

1. Write original Basic summaries and exact Ship/MuseumSite proposed records.
2. Freeze names, aliases, hull numbers, slugs, and deterministic IDs.
3. Complete entrance/visitor-footprint coordinate QA and address verification.
4. Refresh time-sensitive status evidence.
5. Add an explicit Batch 4 allowlist without changing earlier batches.
6. Test Unicode and ASCII aliases for `Sūduvis`, `Pointe-au-Père`, `İzmit`, `Hızırreis`, and `Glória`.
7. Run local fixture validation and Decimal readback simulation.
8. Perform read-only Supabase baseline, duplicate, and fingerprint checks.
9. Stop for editorial review before any remote write.
