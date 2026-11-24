# Global catalog coverage-gap audit

Status: research complete; editorial review required before Batch 4 production preparation

Research date: 2026-11-24

Published baseline: 52 Ships / 37 MuseumSites

Expanded research inventory: 111 candidates / 89 researched MuseumSite keys

## Executive finding

The published catalog demonstrates global discovery, but it is not yet representative of the preserved-warship landscape. Its 52 Ships are concentrated in the United States, United Kingdom, Australia, and north-western Europe. Canada, Finland, Estonia, Lithuania, Norway, Italy, Portugal, Malaysia, Pakistan, and Turkey have no published Ship despite well-supported museum vessels. South America remains thin, and Africa has only one published South African vessel.

This audit compared all 81 pre-audit records with the published Batch 1–3 manifests before searching official museum, navy, government, heritage, country-specific, and supplementary global-list sources. It adds 30 genuinely new records: 25 eligible, 3 uncertain, and 2 excluded. The result is not claimed to be exhaustive and is not an import queue.

## Method and evidence standard

1. Parsed canonical names, slugs, hull numbers, former affiliations, site keys, and countries from the existing inventory and manifests.
2. Used Wikipedia museum-ship, U.S. military museum-ship, and displayed-submarine lists for discovery and cross-checking only.
3. Required an official museum/operator, navy, government, national heritage, or credible institutional source for eligibility and location wherever available.
4. Kept current vessel access separate from general site opening. Unsupported access remains `UNKNOWN`.
5. Applied the unchanged PRD scope. Authentic surviving and restored-original sailing warships remain eligible; replicas and small torpedo boats remain excluded.
6. Recorded preliminary site coordinates for bounds and duplicate checks. Production still requires entrance/visitor-footprint QA.

### Discovery-source set

- [Wikipedia — List of museum ships](https://en.wikipedia.org/wiki/List_of_museum_ships)
- [Wikipedia — List of museum ships of the United States military](https://en.wikipedia.org/wiki/List_of_museum_ships_of_the_United_States_military)
- [Wikipedia — List of submarines on display](https://en.wikipedia.org/wiki/List_of_submarines_on_display)
- National and country-level directories including Chile's Registro de Museos, Suomenlinna/Military Museum, Lithuanian Sea Museum, Turkish Museums, South Australian History Network, and official naval-museum directories.
- Direct museum, navy, government, preservation-organization, and national-tourism sources recorded per candidate in `new-candidates.json`.

The three Wikipedia lists were discovery aids only. No candidate received an eligible classification from Wikipedia alone.

## Results

| Classification | Count | Treatment |
| --- | ---: | --- |
| Eligible | 25 | Retain in worldwide inventory; may proceed to a later production-research gate. |
| Uncertain | 3 | BAE Abdón Calderón, Changzheng 1, and SAS Durban need a material evidence or authenticity decision. |
| Excluded | 2 | Olympias is a modern replica; Drazki is a PRD-excluded small torpedo boat with complex continuity. |
| **Total** | **30** | All remain documented; only eligible records may be shortlisted without another decision. |

## Material exceptions

### BAE Abdón Calderón

Ecuadorian naval material and the national museum directory support the memorial identity. The ship was dismantled and reconstructed ashore, however, and the audit could not establish enough original-vessel continuity or a current official visitor page. Keep it `uncertain`.

### Changzheng 1

Multiple discovery sources identify Type 091 submarine 401 at Qingdao and the official museum domain exists, but that domain was not reliably inspectable here. Direct Chinese-source identity, current reservation evidence, and the canonical English name are still needed.

### SAS Durban

Institutional material supports a preserved Ton-class minesweeper at Durban, but no current official operator, condition report, or public-access page was established. It remains research-only.

### Olympias and Drazki

The Hellenic Navy explicitly describes Olympias as a modern replica. Drazki is a small torpedo boat, excluded by the PRD regardless of its additional composite-memorial authenticity issue.

## Identity and shared-site findings

- USS Olympia and USS Becuna are distinct vessels sharing Independence Seaport Museum.
- NRP Barracuda and D. Fernando II e Glória share one Cacilhas site.
- TCG Gayret and TCG Hızırreis share one İzmit site.
- Corbeta ARA Uruguay is not ARA Presidente Sarmiento; the two are separate ships at adjacent Buenos Aires docks.
- Flore and Argonaute are not the already documented Espadon or Le Redoutable.
- HMAS Whyalla is not HMAS Castlemaine despite their shared class.
- All 30 new slugs are unique against the pre-audit inventory.

## Status cautions

- HMCS Haida and Vesikko were seasonally closed on the review date; this is not permanent closure.
- HNoMS Narvik has verified preservation but insufficient current boarding evidence, so remains `UNKNOWN`.
- P-913 Zeta has current official guided-interior evidence and requires advance booking.
- HTMS Prasae is a public memorial; unrestricted interior access is not claimed.
- A MuseumSite's opening status must never be inherited by a Ship.

## Deliverables and inventory impact

- `new-candidates.json` contains all 30 new records and exact evidence URLs.
- `coverage-matrix.md` compares regions, vessel types, and evidence strength.
- `batch-4-recommendations.md` separates a 19-Ship recommendation from the full research inventory.
- `../candidate-inventory.json` now contains 111 candidates across 89 site keys.

The inventory totals are research bookkeeping, not a worldwide ceiling. The audit is ready for editorial review, but no Batch 4 production manifest, deterministic IDs, allowlist, dry-run, or database preflight has been prepared.
