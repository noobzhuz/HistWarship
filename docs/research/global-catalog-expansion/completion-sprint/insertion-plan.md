# Completion-sprint insertion plan

Target project: `ddsyfvmbxowseykvyozf`

Current verified baseline: 71 Ships / 53 MuseumSites

This plan prepares, but does not authorize, five transactions. Each transaction requires a fresh read-only preflight and a separate explicit write authorization.

## Cumulative plan

| Batch | Before | Site inserts | Ship inserts | Reused sites | After |
| --- | --- | ---: | ---: | --- | --- |
| 5 | 53 sites / 71 ships | 13 | 13 | None | 66 / 84 |
| 6 | 66 / 84 | 11 | 15 | None | 77 / 99 |
| 7 | 77 / 99 | 7 | 12 | None | 84 / 111 |
| 8 | 84 / 111 | 6 | 10 | `dutch-navy-museum`, `naval-museum-gdynia` | 90 / 121 |
| 9 | 90 / 121 | 9 | 11 | `espaco-cultural-da-marinha` | 99 / 132 |

Every batch plans zero updates and zero deletes. Existing-site reuse must compare the current persisted site identity without writing it.

## Transaction requirements

Each future authorization should use the established insertion workflow:

1. Verify both configured database URLs resolve to project `ddsyfvmbxowseykvyozf`.
2. Verify the expected preceding catalog count and protected Community baseline.
3. Validate the exact batch allowlist, deterministic IDs, slugs, identities, and site relationships.
4. Refresh time-sensitive status evidence. Any material payload change returns to editorial review.
5. Create a private snapshot under `.local/catalog-snapshots/`.
6. Run the read-only planner and require the manifest's exact insert count, zero updates, and zero deletes.
7. Execute one atomic transaction with the existing 30-second timeout and no automatic retry.
8. Read back canonical values, compare protected catalog/Community fingerprints, and require a zero-write idempotency plan.

## Batch rationale

### Batch 5 — major U.S. ships

Thirteen independent sites keep the transaction at 26 rows while filling the largest high-visibility gaps: nuclear submarine, carriers, Iowa-class battleships, destroyer escort, submarine, and amphibious landing ships.

### Batch 6 — shared North American collections

Shared sites stay intact: Constellation and Torsk in Baltimore; Cavalla and Stewart at Galveston; The Sullivans, Little Rock, and Croaker at Buffalo. HMCS Sackville remains seasonally qualified.

### Batch 7 — northern Europe

The German Naval Museum's four vessels and the Swedish Naval Museum's three vessels are atomic site groups. This batch also adds authentic sailing/training ships and Norway's Utstein.

### Batch 8 — western and southern Europe

This batch deliberately reuses the published Dutch Navy Museum and Gdynia records. Forum Marinum's two naval vessels remain together. Spain becomes a new catalog country through Delfín.

### Batch 9 — wider global coverage

Qingdao's two verified ships share one site; Bauru reuses the published Rio naval cultural centre. Russian identities are prepared conservatively with `UNKNOWN` where current access is not established.

## Artifact mapping

- Exact payloads: `prisma/catalog-insertion-batch-5.ts` through `prisma/catalog-insertion-batch-9.ts`.
- Strict allowlists: `approvedCatalogInsertionScopes` in `prisma/catalog-insertion.ts`.
- Canonical documentation: `batch-5-manifest.json` through `batch-9-manifest.json`.
- Combined review object: `verified-backlog.json`.

Prepared package scripts are read-only until a separately authorized insertion command is deliberately invoked.
