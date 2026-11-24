# Comprehensive catalog completion sprint

Status: research and local production-readiness package complete; database writes require separate authorization

Research date: 2026-11-24

Verified published baseline: 71 Ships / 53 MuseumSites

## Outcome

The reconciled inventory contains 145 vessel candidates. It distinguishes the 71 published Ships from 61 verified unpublished Ships prepared for controlled Basic-tier insertion, six eligible records that still need material evidence, three uncertain-eligibility records, and four exclusions.

The 61 prepared Ships use 46 new MuseumSites and three already-published MuseumSites. Five proposed transactions would bring the catalog to 132 Ships / 99 MuseumSites without updating or deleting an existing row.

This is a practical V1 completion point, not a claim of literal worldwide exhaustiveness. The prepared catalog covers the major publicly presented preserved vessels found in the source families checked, while retaining a short evidence queue and documenting regional limitations.

## Completion criteria

A candidate is `verified-ready` only when the package establishes:

- an original or continuously preserved eligible vessel rather than a modern replica;
- a stable canonical identity and non-colliding slug;
- a current MuseumSite association and present-day country;
- an official or authoritative identity/preservation source;
- a visitor-footprint or entrance coordinate with provenance;
- an original Basic Ship summary and, for new sites, an original Basic MuseumSite summary;
- a cautious status with dated evidence, or `UNKNOWN` when current access is not established;
- deterministic IDs, approved placeholders, exact batch membership, and a zero-update/zero-delete plan.

## Reconciliation totals

| Disposition | Count | Treatment |
| --- | ---: | --- |
| Published | 71 | Protected existing records; never insert or update in this sprint. |
| Verified eligible and ready | 61 | Prepared in completion Batches 5–9. |
| Eligible but requiring evidence | 6 | Retain for targeted follow-up; no payload. |
| Uncertain eligibility | 3 | Requires a product/authenticity decision or stronger continuity evidence. |
| Excluded | 4 | Preserve the reason and provenance; never import automatically. |
| **Total** | **145** | No duplicate Ship identity is counted across dispositions. |

Canonical dispositions are in `reconciled-inventory.json`; full prepared payloads are in `verified-backlog.json` and the five batch manifests.

## Prepared batches

| Batch | Focus | New sites | New Ships | Inserts | Updates | Deletes |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 5 | Major U.S. capital ships, carriers, escorts, and landing ships | 13 | 13 | 26 | 0 | 0 |
| 6 | North American shared collections and additional U.S. museum ships | 11 | 15 | 26 | 0 | 0 |
| 7 | United Kingdom, Germany, Sweden, and Norway | 7 | 12 | 19 | 0 | 0 |
| 8 | Western and southern Europe; reuses Gdynia and the Dutch Navy Museum | 6 | 10 | 16 | 0 | 0 |
| 9 | India, China, Brazil, Turkey, Malaysia, Pakistan, and Russia | 9 | 11 | 20 | 0 | 0 |
| **Total** |  | **46** | **61** | **107** | **0** | **0** |

## Material editorial exceptions

- `UNKNOWN` is intentional for Wilhelm Bauer, Gorch Fock I, ORP Sokół, both Qingdao vessels, TCG Uluçalireis, and three Russian museum submarines where identity and preservation are verified but current ship-specific access is not.
- Jarramas, Bremön, Västervik, Karjala, Keihässalmi, USS LST-393, USS Edson, HMCS Sackville, USS The Sullivans, and USS Croaker are marked `TEMPORARILY_CLOSED` for documented seasonal or limited-current access. This does not mean permanent closure.
- USS Pampanito's operator showed a weather closure on the research date. Its status must be refreshed immediately before an authorized insertion.
- Karjala uses the existing `CORVETTE` enum with the precise visitor-facing label `Turunmaa-class gunboat`; no schema change is needed.
- HSwMS Västervik and Gepard qualify under the PRD's larger-missile-boat inclusion. Small motor torpedo boats remain excluded.
- Ouessant keeps its French identity and country while being physically displayed in Malaysia.
- Historic Ships in Baltimore, Buffalo Naval Park, the German Naval Museum, the Swedish Naval Museum, Forum Marinum, Qingdao, and Galveston keep their shared vessels together in one site record.

## Files in this package

- `reconciled-inventory.json`: all 145 dispositions with source provenance.
- `verified-backlog.json`: exact prepared records grouped by transaction.
- `batch-5-manifest.json` through `batch-9-manifest.json`: canonical per-batch manifests.
- `deferred-and-excluded.md`: unresolved and excluded records with specific reasons.
- `insertion-plan.md`: ordering, counts, reuse, safeguards, and expected cumulative catalog sizes.
- `coverage-evidence.md`: source families, regional passes, diminishing-return finding, and remaining limitations.

No production database write, migration, full Seed, image download, commit, push, or deployment is part of this package.
