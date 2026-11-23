# Global catalog content tiers

Status: Approved public-content policy; incorporated into `docs/CONTENT_STANDARDS.md` during Phase 2A
Reviewed against the repository: 2026-11-22

This proposal keeps the existing factual-verification rules but introduces a lower completeness tier for future expansion. The current nine Ships and seven MuseumSites remain **Enriched**. A new **Basic** tier is intended to make geographically broader discovery possible while keeping every published fact traceable and every unknown honest.

Basic records are approved for public publication when they meet the requirements below and pass a controlled batch review. `docs/CONTENT_STANDARDS.md` is the operative policy; this document preserves the Phase 1 rationale and compatibility assessment.

## Basic tier

A Basic record is suitable for map and search discovery, but is not represented as a fully researched visitor guide.

### Basic Ship requirements

| Requirement | Current field or behavior | Rule |
| --- | --- | --- |
| Verified identity | `name`, `slug`, `alternateNames`, `hullNumber` | Use an official or institutional source. Record alternate names only when verified and useful. |
| Verified site association | `siteId` / `site` | The preserved vessel must be tied to its real MuseumSite. Never create a per-ship map marker. |
| Type and country | `type`, `typeLabel`, `country`, `nation` | Use the closest existing enum plus an accurate visitor-facing label. `OTHER` is acceptable when the enum is not exact. |
| Short original summary | `summary` | One or two original sentences identifying the vessel and why it is relevant at this location. Do not imply onboard access. |
| Authoritative source | `officialWebsite`, `sourceNotes` | At least one official museum, navy, government, or preservation source, with research date. |
| Status disposition | status fields | Use a non-`UNKNOWN` value only when a current official source supports it. Otherwise use `UNKNOWN`. |
| Technical fallback image | `heroImageUrl` | Use `/placeholder-ship.svg` until a separately licensed image is approved. A placeholder Basic record is not Enriched. |

Class, launch year, commissioned/decommissioned dates, overview, Why Visit, history, technical specifications, and ship-specific visitor notes are not required for Basic publication. If supplied, they must meet the same sourcing rules as Enriched content.

### Basic MuseumSite requirements

| Requirement | Current field or behavior | Rule |
| --- | --- | --- |
| Verified identity | `name`, `slug` | Use the official visitor-facing venue name. |
| Location | `city`, `country`, `latitude`, `longitude` | Record a preliminary site centroid from a traceable map or official location source, then complete coordinate QA before database insertion. |
| Ship relationships | `ships` | Verify all included vessels are physically associated with the site; deduplicate shared venues. |
| Short original summary | `summary` | Explain what the site is and which preserved-vessel experience it anchors. |
| Authoritative visitor link | `officialWebsite`, `sourceNotes` | Prefer the operator's page. Record the research date. |
| Status disposition | status fields | Non-`UNKNOWN` requires dated official evidence. Unknown hours or access remain `UNKNOWN`. |
| Technical fallback image | `heroImageUrl` | Use `/placeholder-site.svg` until separately licensed imagery is approved. |

Address, description, visitor planning, accessibility notes, and visit duration may remain unset in Basic. Missing accessibility guidance must never be converted into a claim that a site is inaccessible.

## Enriched tier

Enriched records meet the Ship or MuseumSite launch standard in `docs/CONTENT_STANDARDS.md`. In addition to Basic identity and location, they include the visitor-oriented narrative, source coverage, status research, practical guidance, and licensed hero imagery required there. `whyVisit` remains essential for an Enriched Ship.

The existing nine Ships and seven MuseumSites retain this tier. Expansion does not demote them or justify reducing their source or image quality.

## Status and uncertainty rules

- `UNKNOWN` is a valid researched result, not a placeholder for guessing.
- `OPEN`, `TEMPORARILY_CLOSED`, `EXTERIOR_ONLY`, `MEMORIAL_ONLY`, or `CLOSED` require a current official visitor source and `statusUpdatedAt`.
- Basic records should link to current visitor information rather than copying time-sensitive prices or hours into durable summaries.
- Operational evidence should normally be rechecked within 90 days of a public release and again immediately before launch. A page being online does not prove that all vessel areas are open.
- Preliminary coordinates identify the MuseumSite, not a specific gangway. They must be checked against the official visitor entrance or site footprint before insertion.

## Existing implementation compatibility

### Compatible without schema or UI changes

- `MuseumSite` already requires the Basic core: name, slug, summary, country, and coordinates.
- `Ship` already requires name, slug, summary, type, and a MuseumSite relationship. Class and launch year are nullable in Prisma.
- Ship and site pages conditionally omit optional sections. A Basic page can render its identity, summary, associated site, and any verified status without empty narrative panels.
- `/api/search` searches both models, returns direct entity links, uses `typeLabel` when an enum is broader, and now generates Unicode query variants for the approved ASCII search cases.
- `getMapSites()` already creates one marker per MuseumSite and lists all associated Ships in the popup, so shared sites reduce marker duplication naturally.
- Home Random Discovery falls back from `whyVisit` to `summary` and from a missing image to the existing placeholder.
- The image-attribution helper returns no credit for an unmanifested placeholder, which is appropriate.

### Phase 2A implementation support

No Prisma migration is justified. Phase 2A provides the required infrastructure without adding production records:

1. `SeedShip.className` and `SeedShip.launched` are optional and absence maps to Prisma `null`. Do not invent a class or launch year to satisfy TypeScript.
2. The ship-type mapper covers the existing enum categories, using `OTHER` plus an exact `typeLabel` where no enum is precise.
3. Carry `region` and `alternateNames` only for approved records that need them; both fields already exist in Prisma.
4. The separate catalog-insertion planner and adapter require an explicit batch allowlist, deterministic IDs, collision and relationship checks, a private snapshot, transaction boundaries, exact project identity, readback isolation, and a zero-write repeat plan. The Step 8 updater remains update-only.
5. Canonical expansion inputs require explicit placeholder paths so the technical fallback is deterministic and testable.

## Approval gates

A Basic record may enter an implementation batch only when:

- identity, site association, location, type, country, and summary are complete;
- the official or institutional source is reachable and recorded;
- coordinate provenance is recorded and coordinate QA is complete;
- the status is supported by fresh evidence or deliberately `UNKNOWN`;
- slug and site deduplication checks pass;
- uncertainties do not change the entity's identity or physical location.

A record requiring a new relationship model, uncertain preserved-vessel identity, unsupported public-access claim, or unsafe database update is escalated rather than inserted.

## Collection scope and authenticity

The Basic tier does not narrow `docs/PRD_EN.md`. All established included vessel categories remain eligible, including amphibious ships, minesweepers, training ships, authentic historic sailing warships, and larger missile boats. Existing exclusions for civilian and merchant vessels, tugboats, fishing vessels, small patrol or torpedo boats, and sites without surviving vessel remains continue to apply.

For an older or potentially reconstructed vessel, research must record one of:

- `Original preserved vessel`
- `Restored/reconstructed original`
- `Modern replica`
- `Uncertain authenticity`

Major restoration is compatible with eligibility when the historical vessel's identity and preservation continuity are verifiable. A newly built replica or full-scale reproduction without that continuity is excluded. Uncertainty goes to editorial review; it must not be resolved by inventing a percentage-of-original-material threshold.

Inventory discovery has no numerical eligibility cap. Waves and implementation checkpoints exist to control research quality and database risk, not to redefine the PRD's collection boundary.
