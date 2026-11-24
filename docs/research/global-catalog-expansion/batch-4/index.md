# Global Catalog Expansion — Batch 4 production readiness

Status: Inserted and verified; awaiting final acceptance
Research and status review date: 2026-11-24
Target project for read-only preflight: `ddsyfvmbxowseykvyozf`

## Scope

Batch 4 inserted **19 new Ships at 16 new MuseumSites** from the verified 52-Ship / 37-site baseline. It reused no existing MuseumSite and completed **35 INSERT / 0 UPDATE / 0 DELETE**. The canonical production payload is `prisma/catalog-insertion-batch-4.ts`; `batch-4-manifest.json` records deterministic identities, source provenance, coordinate QA, and reviewer-facing exceptions.

| Country | Ships | MuseumSite |
| --- | --- | --- |
| Canada | HMCS Haida; HMCS Onondaga | HMCS Haida National Historic Site; Pointe-au-Père Maritime Historic Site |
| United States | USS Olympia (C-6); USS Becuna (SS-319) | Independence Seaport Museum |
| Argentina | Corbeta ARA Uruguay | Buque Museo Corbeta ARA Uruguay |
| Chile | Submarino O'Brien | Museo Submarino O'Brien |
| Finland | Vesikko | Submarine Vesikko at Suomenlinna |
| Estonia | EML Lembit | Seaplane Harbour |
| Lithuania | M52 Sūduvis | M52 Sūduvis Museum Ship |
| Norway | HNoMS Narvik (F304) | KNM Narvik Museum Ship |
| Italy | Enrico Toti (S 506); Nazario Sauro (S 518) | National Museum of Science and Technology Leonardo da Vinci; Galata Museo del Mare |
| Portugal | NRP Barracuda (S164); Fragata D. Fernando II e Glória | Cacilhas Naval Museum Centre |
| France | Flore (S645) | Submarine Flore-S645 and Museum |
| Thailand | HTMS Prasae (PF-2) | HTMS Prasae Memorial |
| Turkey | TCG Gayret (D352); TCG Hızırreis (S342) | İzmit Museum Ships |
| Australia | HMAS Whyalla (J153) | Whyalla Maritime Museum |

All records use deterministic `catalog-ship-<slug>` and `catalog-site-<slug>` identities and the approved Basic-tier placeholders. No existing Enriched or Basic record is an insert target.

## Source and coordinate QA

Identity, hull or pennant numbers, preserved-vessel status, visitor-facing site names, and current access evidence use official museum, navy, government, national heritage, or national tourism sources. Coordinates were checked against the official address or location description and an OpenStreetMap entrance, berth, vessel, dry-dock, or museum footprint rather than a city centroid.

Important source groups:

- Parks Canada and Canadian Navy history: <https://parks.canada.ca/lhn-nhs/on/haida> and <https://www.canada.ca/en/navy/services/history/ships-histories/onondaga.html>
- Independence Seaport Museum: <https://www.phillyseaport.org/admissons-hours-of-operation/>
- Argentine and Chilean public institutions: <https://www.argentina.gob.ar/armada/museos/buque-uruguay>, <https://ccm-valdivia.cl/webccm/index.php/quienes-somos/museo-submarino-obrien>, and <https://www.registromuseoschile.cl/663/w3-article-119207.html>
- Finnish, Estonian, Lithuanian, and Norwegian institutions: <https://sotamuseo.fi/en/submarine-vesikko>, <https://meremuuseum.ee/lennusadam/en/>, <https://www.muziejus.lt/en/frequently-asked-questions>, and <https://www.forsvarshistoriskmuseum.no/marinemuseet/en>
- Italian museums: <https://www.museoscienza.org/it/visitare/sottomarino-toti> and <https://en.galatamuseodelmare.it/museo/nazario-sauro/>
- Portuguese Navy: <https://cultura.marinha.pt/pt/espacoeventos/fdfg> and <https://cultura.marinha.pt/pt/dfernando_web/multimedia_web/Paginas/submarino-barracuda.aspx>
- French, Thai, Turkish, and Australian visitor sources: <https://www.la-flore.fr/en/home>, <https://www.thailandtourismdirectory.go.th/en/attraction/1762>, <https://turkishmuseums.kprod.kultur.gov.tr/museum/detail/22320-izmit-muze-gemiler-mudurlugu/22320/1>, and <https://southaustralia.com/products/eyre-peninsula/attraction/whyalla-maritime-museum>

The Lithuanian Sea Museum publishes Sūduvis's location descriptively as Royal Danė Quay near Castle Bridge rather than as a numbered street address. That description is retained instead of inventing a street number.

## Exception-only editorial review

- **HMCS Haida — `TEMPORARILY_CLOSED`.** Parks Canada explicitly states that the site is closed for the 2026 season. The closure is seasonal, not permanent; no unsupported next-season date is recorded.
- **HMCS Onondaga — `TEMPORARILY_CLOSED`.** The 2026 operator-region schedule documents June-through-October submarine access. On 2026-11-24 the ordinary visitor season has ended; no reopening date is inferred.
- **Vesikko — `TEMPORARILY_CLOSED`.** Official Suomenlinna guidance identifies Vesikko as a summer-only museum. The record does not imply winter access.
- **HNoMS Narvik — `UNKNOWN`.** The Norwegian Naval Museum confirms that the adjacent frigate is not part of its collection and is independently operated by the KNM Narvik Foundation. The payload therefore uses a distinct `knm-narvik-museum-ship` MuseumSite rather than misrepresenting the naval museum as operator. A reliable current foundation opening calendar was not accessible, so neither ship nor site inherits the naval museum's hours.
- **ARA Uruguay identity.** The official Navy address is Avenida Alicia Moreau de Justo 500 at Dock 4. ARA Presidente Sarmiento remains the separate existing record at its Dock 3 / number 900 berth; IDs, slugs, sites, and coordinates do not overlap.
- **Independence Seaport Museum shared site.** Olympia general admission and Becuna's separately ticketed guided package are represented as distinct ship access facts at one MuseumSite.
- **Cacilhas shared site.** Barracuda and D. Fernando II e Glória share one dry-dock museum centre. D. Fernando is classified as a restored/reconstructed original with preservation continuity, not a modern replica.
- **İzmit shared site.** Gayret and Hızırreis share one MuseumSite; both retain their Turkish and former U.S. identities in searchable alternate names.
- **HTMS Prasae — `MEMORIAL_ONLY`.** The official Thai tourism directory verifies a public memorial and learning site but not unrestricted onboard access. The ship record does not promise interior entry.
- **P-913 Zeta.** The Slovenian submarine is already present in the wider inventory as eligible research-only candidate `p-913-zeta`. It is not silently added to Batch 4.

No accessibility, ticket inclusion, onboard route, or specific compartment access is inferred from general site opening information.

## Production-readiness controls

- Explicit Batch 4 allowlist: 16 site slugs and 19 ship slugs only.
- Exact target-project guard: `ddsyfvmbxowseykvyozf` for both configured database URLs.
- Existing atomic Prisma transaction, 30-second execution timeout, exact decimal canonicalization, identity collision checks, snapshot behavior, and Community isolation remain unchanged.
- The execution entry point required exactly 37 MuseumSites / 52 Ships and 3 profiles / 18 posts / 20 comments / 6 tags / 0 proposals before the authorized write.
- Post-write expectations are 53 MuseumSites / 71 Ships, exact readback, unchanged out-of-scope fingerprints, and zero-write second planning.
- No full Seed, migration, update, delete, image download, or dependency is part of this batch.

## Readiness verification

Completed on 2026-11-24:

- local first-run planner: 16 MuseumSite inserts, 19 Ship inserts, 35 total writes, 0 updates, and 0 deletes;
- realistic Prisma Decimal readback simulation: 0 planned writes after all 35 proposed records are represented;
- read-only Supabase project identity: `ddsyfvmbxowseykvyozf` from both configured connection URLs;
- remote baseline: 37 MuseumSites / 52 Ships;
- Community baseline: 3 profiles / 18 posts / 20 comments / 6 tags / 0 proposals;
- remote read-only plan: 35 inserts, 0 updates, and 0 deletes, with no ID, slug, name, or relationship collision;
- reused MuseumSites: 0; each of the three approved shared-site groups resolves to one new marker;
- final pre-write snapshot: `.local/catalog-snapshots/global-catalog-expansion-batch-4-2026-11-24T19-41-55.622Z.json` (gitignored and not a production artifact);
- controlled transaction: 16 MuseumSite inserts, 19 Ship inserts, 0 updates, and 0 deletes;
- post-insertion catalog: 53 MuseumSites / 71 Ships; Community counts and protected fingerprints unchanged;
- read-only post-insertion planner: 0 inserts, 0 updates, and 0 deletes; all 35 targets recognized as exact matches;
- local production-build QA: all 35 new routes returned HTTP 200 with canonical names and placeholders, 53 map-marker payloads rendered, shared-site groups and approved status labels matched, and canonical/alias/ASCII searches passed;
- 163 automated tests, Prisma validation, lint with two pre-existing warnings, production build, and `git diff --check` passed.

No additional database write is authorized by this completed verification.
