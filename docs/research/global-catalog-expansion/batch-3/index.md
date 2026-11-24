# Global Catalog Expansion — Batch 3 research and production readiness

Status: Inserted, verified, and accepted
Research date: 2026-11-24
Verified project: `ddsyfvmbxowseykvyozf`

## Batch summary

Batch 3 added **17 new Ships at 15 new MuseumSites**, with no existing-site reuse. The controlled transaction completed **32 INSERT / 0 UPDATE / 0 DELETE** from the verified 35-Ship / 22-site baseline. The verified catalog now contains 52 Ships and 37 MuseumSites.

All records use deterministic `catalog-ship-<slug>` or `catalog-site-<slug>` identities and the approved Basic-tier placeholder assets. The canonical payload is `prisma/catalog-insertion-batch-3.ts`; `batch-3-manifest.json` records research provenance and reviewer-facing decisions.

## Selected records by country

| Country | Ships | MuseumSite |
| --- | --- | --- |
| Taiwan | Te Yang (DDG-925) | Navy Destroyer Museum, Tainan |
| South Korea | ROKS Seoul (FF-952) | Seoul Battleship Park |
| Indonesia | KRI Pasopati 410 | Surabaya Submarine Monument |
| Australia | HMAS Diamantina (K377); HMAS Ovens; HMAS Castlemaine (J244) | Queensland Maritime Museum; WA Maritime Museum; HMAS Castlemaine Museum |
| Brazil | Riachuelo (S-22) | Espaço Cultural da Marinha |
| Argentina | ARA Presidente Sarmiento | ARA Presidente Sarmiento Museum Ship |
| Peru | BAP Abtao | Submarine Abtao Museum |
| Chile | Huáscar | Huáscar Historic Relic |
| Poland | ORP Błyskawica | Naval Museum in Gdynia |
| Denmark | HDMS Peder Skram; HDMS Sælen; HDMS Sehested | Museum Ships at Holmen |
| Netherlands | HNLMS Abraham Crijnssen | Dutch Navy Museum |
| South Africa | SAS Assegaai (S99) | SAS Assegaai Submarine Museum |
| Israel | INS Gal | Clandestine Immigration and Naval Museum |

The selection fills East Asian, Oceanian, South American, continental European, African, and Middle Eastern gaps while keeping every proposed vessel inside the PRD's eligible type and authenticity rules. HDMS Sehested is treated as a larger missile boat; Huáscar uses the existing `OTHER` enum with the precise visitor-facing label `Ironclad turret ship`.

## Source and coordinate QA

Identity and museum association use official museum, navy, municipal, government, or national-tourism sources. Original English Basic summaries avoid unsupported access promises. Every site coordinate was checked against an operator/government address and an OpenStreetMap entrance, berth, ship, park, or museum footprint rather than copied as a city centroid.

Key primary sources include:

- Tainan Cultural Affairs Bureau: <https://historic.tainan.gov.tw/index.php?id=166&index=1&lang=en&option=module&task=pageinfo>
- Seoul Metropolitan Government: <https://hangang.seoul.go.kr/www/contents/803.do?mid=527>
- Indonesia Travel: <https://www.indonesia.travel/id/en/destination/java/east-java/monumen-kapal-selam-surabaya>
- Queensland Maritime Museum and Royal Australian Navy: <https://maritimemuseum.com.au/learn/collections/vessels/ww2-frigate-hmas-diamantina/> and <https://seapower.navy.gov.au/history/units/hmas-diamantina-i>
- WA Maritime Museum: <https://visit.museum.wa.gov.au/maritime/hmas-ovens>
- Brazilian Navy heritage directorate: <https://www.marinha.mil.br/dphdm/espaco-cultural-da-marinha>
- Argentine, Chilean, and Polish naval institutions: <https://www.argentina.gob.ar/armada/museos/buque-presidente-sarmiento>, <https://www.armada.cl/unidades-navales/superficie/reliquia-historica/rh-huascar>, and <https://muzeummw.pl/en/price-list-and-opening-hours/?phrase=2026>
- Danish Defence and National Museum of Denmark: <https://www.forsvaret.dk/da/service/nyholm/Museumsskibene/> and <https://en.natmus.dk/museums-and-palaces/the-ships/>
- Dutch Navy Museum: <https://www.marinemuseum.nl/en/ships/>
- South African Naval Heritage Trust/operator: <https://navalheritagetrust.co.za/sas-assegaai/> and <https://assegaai-submarine.co.za/>
- Israeli heritage institution: <https://shimur.org/sites/clandestine-immigration-and-naval-museum-in-haifa/?lang=en>

## Access-status findings and material exceptions

- **HMAS Ovens — TEMPORARILY_CLOSED.** Rechecked 2026-11-24: the official WA Maritime Museum branch page, labelled “updated two years ago,” and the official HMAS Ovens exhibition page, labelled “updated seven years ago,” both currently display a temporary-closure notice. Separate `visit.museum.wa.gov.au` visit/tour pages reviewed the same day still advertise sessions but show no clear update date. The two explicit closure notices are therefore the best current evidence. The MuseumSite itself remains `OPEN`, and no reopening date is recorded.
- **ORP Błyskawica / Naval Museum in Gdynia — TEMPORARILY_CLOSED.** Rechecked 2026-11-24: the live opening-information page closes the whole ship for winter through 2027-03-31. The museum's August 2026 modernization notice describes the in-season arrangement: visitors board the upper deck, while the interior exhibition and engine-room route are closed. This is restricted onboard access rather than shore-only exterior viewing; weather and naval events can also cause short-notice closures.
- **Museum Ships at Holmen and its three ships — UNKNOWN.** The canonical site remains at Nyholm/Holmen, Elefanten 2, 1439 Copenhagen K, with all three ships associated there. The venue confirms the Copenhagen naval-base setting; separate National Museum ship pages render Holbæk shipyard address/hours. A current vessel-specific opening calendar was not established, so all three Ship statuses remain `UNKNOWN`.
- **BAP Abtao / its site — UNKNOWN.** Institutional and operator sources verify identity and location; sufficiently fresh official operational evidence was not established.
- **INS Gal / Haifa site — UNKNOWN.** Preservation and museum association are verified. Current public operation under regional conditions was not independently established.
- **Riachuelo / Espaço Cultural da Marinha — OPEN with dated caveat.** The Brazilian Navy page reviewed on 2026-11-24 advertises public operation and a short scheduled maintenance closure on 2026-12-02–06; the durable summary does not imply uninterrupted access.
- **INS Mivtach — deferred, not payload.** Official heritage material confirms the museum vessel, but the available primary evidence does not adequately resolve the PRD's “larger missile boat” threshold. It remains a research candidate for editorial classification.

No individual Ship status was inferred from its MuseumSite. Unknown accessibility or boarding facts remain unset.

## Continued worldwide discovery

Six research-only candidates were added to the worldwide inventory and are not insertion targets: Navio-Museu Bauru, ORP Sokół, HNLMS Tonijn, HNLMS Schorpioen, Espadon, and TCG Uluçalireis. The first four reuse Batch 3 sites; Espadon and Uluçalireis introduce two prospective sites. Uluçalireis still needs current status and coordinate research.

## Production-readiness controls

- Explicit Batch 3 allowlist: 15 site slugs and 17 ship slugs only.
- Target-project guard remains `ddsyfvmbxowseykvyozf` for both connection configurations.
- Existing 30-second atomic transaction, exact decimal canonicalization, collision checks, snapshots, community isolation, and zero-write idempotency checks remain unchanged.
- The prepared execution entry point requires the exact 35/22 catalog and 3 profiles / 18 posts / 20 comments / 6 tags / 0 proposals baseline before it can write.
- No full Seed, migration, update, delete, image download, or dependency is part of this batch.

## Verification record

Completed on 2026-11-24:

- read-only Supabase baseline: 35 Ships / 22 MuseumSites;
- community baseline: 3 profiles / 18 posts / 20 comments / 6 tags / 0 proposals;
- pre-write planner result: 32 inserts, 0 updates, and 0 deletes;
- controlled transaction result: 15 MuseumSite inserts, 17 Ship inserts, 0 updates, and 0 deletes;
- post-insertion counts: 52 Ships / 37 MuseumSites;
- read-only idempotency result: 0 inserts, 0 updates, and 0 deletes;
- pre-existing catalog and Community fingerprints remained unchanged;
- all proposed IDs and slugs were conflict-free; no existing MuseumSite was reused;
- realistic Prisma Decimal readback: zero planned writes after simulated insertion;
- 159 automated tests passed across catalog, integration, activity, comments, image attribution, and seed-content suites;
- Prisma validation, lint (two pre-existing warnings), production build, and `git diff --check` passed.

No further database writes are authorized as part of this completed Batch 3 milestone.
