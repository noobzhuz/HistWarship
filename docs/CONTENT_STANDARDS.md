# Warship Explorer Content Standards

Status: V1 working standard for enriched content and controlled Basic-tier catalog expansion.

This document translates the V1 product requirements into practical content, research, status, and image standards for the existing launch catalog. It is subordinate to `docs/PRD_EN.md`, which remains the primary product source of truth.

The standards are designed for the current Prisma models, seed pipeline, and Ship and MuseumSite detail pages. They define the approved Basic and Enriched publication tiers, but do not authorize any particular catalog insertion, image download, database write, or factual content change by themselves.

## 1. Purpose and principles

V1 content should help a first-time visitor:

1. Understand what a ship or museum site is.
2. Understand why the ship is worth experiencing in person.
3. Find reliable practical information for planning a visit.
4. Recognize when information is unknown, disputed, or time-sensitive.
5. Follow sources for current or more detailed information.

Apply these principles throughout Step 8:

- Discovery comes before popularity. Do not rank or promote records based on fame.
- Write for casual visitors while retaining accurate terminology for enthusiasts.
- Prefer useful, verifiable visitor context over exhaustive specifications.
- Distinguish database-required fields from launch-essential content. A page rendering successfully does not make its record launch-ready.
- Distinguish unknown information from confirmed negative information. `UNKNOWN` is not the same as closed, inaccessible, absent, or unavailable.
- Do not fill a field merely to avoid an empty section. Unsupported certainty is worse than a clearly recorded unknown.
- Do not copy source descriptions. Write original summaries based on verified facts.

### 1.1 Requirement levels

**Essential** means the record cannot be approved as launch-ready until the requirement is satisfied. For fields that legitimately may be unknown, the research outcome must be documented and the product value must remain honestly `UNKNOWN` or empty.

**Recommended** means the field materially improves the visitor experience and should be included when reliable information is available. Its absence alone does not block launch if research has been completed and recorded.

**Optional** means the field may add value but is not required for V1 launch and must not delay higher-priority visitor content.

## 2. Current content architecture

### 2.1 MuseumSite support

The Prisma `MuseumSite` model supports:

- Identity: `slug`, `name`, `summary`.
- Location: `city`, `region`, `country`, `address`, `latitude`, `longitude`.
- Description and planning: `description`, `visitorInfo`, `accessibilityNotes`, `visitDurationMinutes`.
- Links and sources: `officialWebsite`, `wikipediaUrl`, `sourceNotes`.
- Status: `openStatus`, `statusNote`, `statusUpdatedAt`, `expectedReopenDate`, `expectedReopenText`, `statusSourceUrl`.
- Images: `heroImageUrl`, `galleryImages`.
- Relationships: Ships and Community posts.

The current MuseumSite page renders the visitor-facing fields above except raw coordinates and `galleryImages`; coordinates are used by the map flow instead. Empty optional sections are omitted. The seed pipeline carries status review dates but does not currently carry `region` or `galleryImages`.

### 2.2 Ship support

The Prisma `Ship` model supports:

- Identity: `slug`, `name`, `alternateNames`, `summary`.
- Classification: `hullNumber`, `shipClass`, `type`, `typeLabel`.
- Origin and dates: `nation`, `country`, `launchedYear`, `commissionedYear`, `decommissionedYear`.
- Preservation and visit status: `preservationStatus`, `openStatus`, `statusNote`, `statusUpdatedAt`, `expectedReopenDate`, `expectedReopenText`, `statusSourceUrl`.
- Editorial content: `overview`, `whyVisit`, `history`, `technicalInfo`, `visitorNotes`.
- Links and sources: `officialWebsite`, `wikipediaUrl`, `sourceNotes`.
- Images: `heroImageUrl`, `galleryImages`.
- Relationships: One required MuseumSite and optional Community posts.

The current Ship page renders the narrative fields, scalar technical values, source links, status, hero image, and associated site. It does not render `alternateNames` or `galleryImages`. The seed pipeline carries ship source notes and status review dates but does not currently carry `alternateNames` or `galleryImages`.

Ship visitor content should complement rather than duplicate the MuseumSite page. The site remains authoritative for address, general accessibility, visit duration, and current venue information; `visitorNotes` should focus on the individual vessel.

### 2.3 Publication tiers

Warship Explorer supports two content-completeness tiers without a Prisma tier column:

- **Basic** records are verified public discovery records. They support map, search, Random Discovery, entity pages, and community relationships, but are not presented as complete visitor guides.
- **Enriched** records meet the fuller visitor-oriented requirements in sections 3 and 4, including Why Visit or site description/planning content and separately approved licensed imagery.

Tier is an editorial readiness classification recorded in research and approval documentation, not a database field. Missing optional content must be omitted from the page, not replaced with invented facts. The existing nine Ships and seven MuseumSites remain Enriched.

#### Basic Ship publication requirements

A Basic Ship must have a verified name and stable slug, a verified MuseumSite association, country or nation, the closest existing `ShipType` plus a precise `typeLabel`, an original one- or two-sentence summary, an authoritative source with research date, and a deliberate status disposition. Non-`UNKNOWN` status still requires dated official evidence. The technical fallback is `/placeholder-ship.svg` until licensed imagery is separately approved.

Class, launch and service dates, overview, Why Visit, history, technical specifications, and ship-specific visitor notes may remain unset. If provided, they must meet the same verification and copyright-safe writing rules as Enriched content. A Basic record must never imply onboard access merely because the vessel is publicly discoverable.

#### Basic MuseumSite publication requirements

A Basic MuseumSite must have a verified identity and stable slug, city and country, source-qualified coordinates that represent the site/POI rather than an individual ship, verified Ship relationships, an original short summary, an authoritative visitor link with research date, and a deliberate status disposition. Non-`UNKNOWN` status requires dated official evidence. The technical fallback is `/placeholder-site.svg` until licensed imagery is separately approved.

Address, full description, visitor planning, accessibility notes, and visit duration may remain unset. Missing accessibility guidance is unknown information, not evidence of inaccessibility. Coordinate provenance and coordinate QA are mandatory before insertion even though the record is Basic.

## 3. Ship content requirements

### 3.1 Essential Enriched Ship content

| Content | Current field or relationship | Launch standard |
| --- | --- | --- |
| Canonical identity | `name`, `slug` | Use the correct public name and a stable canonical slug. Preserve correct diacritics and Unicode. |
| Museum association | `site` / `siteId` | Associate the ship with the correct physical MuseumSite. Do not create a ship map marker. |
| Vessel type | `type`, `typeLabel` | Use the closest supported enum and a clear visitor-facing label where the enum is too broad. |
| Country or nation | `country`, `nation` | Use consistent, historically appropriate wording supported by a reliable source. Do not infer from the present museum location. |
| Summary | `summary` | One concise original paragraph explaining what the vessel is, where it fits historically, and its present preservation context. Avoid marketing language and unsupported superlatives. |
| Why Visit | `whyVisit` | Explain meaningful in-person visitor value. Identify what makes seeing this ship different from reading about it. Do not merely repeat battles, awards, dates, or technical achievements. |
| Ship-specific visitor notes | `visitorNotes` | Provide durable, verified practical context specific to the vessel, or direct the visitor to the associated site for current details. Do not claim access to a deck, compartment, engineering space, turret, or interior without reliable current evidence. |
| Visit-status disposition | `openStatus` and related fields | Use a verified non-`UNKNOWN` value only under the status policy in section 6. A researched `UNKNOWN` value is acceptable. |
| Source coverage | URL fields, `sourceNotes`, research worksheet | Record an official or institutional source where available, at least one reliable historical source, and the research date. Missing official sources must be documented rather than invented. |
| Hero image readiness | `heroImageUrl`, attribution manifest | Use a relevant V1-approved image with complete provenance and license review. A placeholder is not launch-ready. |

### 3.2 Recommended Enriched Ship content

| Content | Current field | Standard |
| --- | --- | --- |
| Overview | `overview` | Expand the summary with two or three short paragraphs about significance, preservation, and visitor context without duplicating Why Visit. |
| History | `history` | Give a concise visitor-level service and preservation history. This is not an exhaustive chronology or academic monograph. |
| Class and hull number | `shipClass`, `hullNumber` | Include when applicable and reliably verified. Do not force hull-number conventions onto ships that did not use them. |
| Key dates | Year fields | Include launch, commission, and decommission years only when the meaning and date are clear. |
| Preservation status | `preservationStatus` | Use a non-`UNKNOWN` value only when a current reliable source supports the condition. Do not infer condition from photographs alone. |
| Basic technical information | `technicalInfo` | Prefer three to six visitor-comprehensible scalar facts, such as length, propulsion context, or principal armament. Avoid long specification dumps. |
| Official ship page | `officialWebsite` | Link the vessel-specific official page where one exists; otherwise use the most relevant official museum page. |
| Supplemental reference | `wikipediaUrl` | Use as a convenient secondary reference, not as the authority for current visitor information. |
| Alternate names | `alternateNames` | Record former, translated, or widely used names when they improve search or recognition. |

### 3.3 Optional or conditional Ship content

| Content | Current field | Standard |
| --- | --- | --- |
| Expected reopening | Reopening fields | Use only when an official source announces a date or wording. Never estimate. |
| Detailed specifications | `technicalInfo` | Add only facts that improve visitor understanding and remain readable in the current scalar-value UI. |
| Gallery imagery | `galleryImages` | Defer until gallery rendering and per-image attribution are approved. |
| Additional historical detail | `history` | Do not delay launch for exhaustive service records, every refit, or every commander. |

### 3.4 Why Visit writing standard

Why Visit is a V1 differentiator and an essential field for every launch Ship.

A strong Why Visit section should answer one or more of these questions:

- What scale, form, machinery, layout, preservation feature, or setting is meaningful to experience in person?
- Why is the surviving vessel unusual or educational?
- How does seeing the ship alongside other vessels or in its current location add context?
- What can a casual visitor understand more clearly by being there?

Why Visit must not:

- Restate the summary or list historical achievements without connecting them to the visit.
- Promise that visitors may enter particular spaces unless current official evidence confirms access.
- Present subjective praise as fact.
- Use popularity, ratings, or fame as the primary reason to visit.

When access varies, use cautious wording such as “the visit can convey the ship's scale” rather than “visitors can enter the engine room.”

## 4. MuseumSite content requirements

### 4.1 Essential Enriched MuseumSite content

| Content | Current field or relationship | Launch standard |
| --- | --- | --- |
| Canonical identity | `name`, `slug` | Use the official or established public name and a stable slug. |
| Location | `city`, `region`, `country`, coordinates | Confirm the physical visitor location. Keep city and administrative region separate where practical. Coordinates must identify the site/POI, not an individual ship. |
| Summary | `summary` | One concise original paragraph describing the destination, its setting, and the nature of the collection. |
| Description | `description` | Explain the visitor experience and collection in more depth without copying official marketing text. |
| Ships present | `ships` relationship | Verify every listed launch Ship is actually associated with the site. Do not use the text list as a substitute for the database relationship. |
| Official visitor link | `officialWebsite` | Use the most relevant official visitor or museum page when one exists. Document its absence in the worksheet if no official site can be found. |
| Visitor information | `visitorInfo` | Give durable planning context. Prefer advice about the nature of the site, weather exposure, stairs/ladders, seasonal variability, or the need to check official guidance over copied hours and prices. |
| Address | `address` | Use the official visitor address when published. Do not infer an address from coordinates. If no reliable visitor address exists, document the research outcome and leave the field empty. |
| Accessibility research | `accessibilityNotes`, worksheet | Record confirmed official guidance. If details cannot be established, say that current accessibility information was not confirmed and direct visitors to the official site or venue. Missing information does not mean inaccessible. |
| Open-status disposition | Status fields | Use a verified non-`UNKNOWN` value only under section 6. A researched `UNKNOWN` value is acceptable. |
| Source coverage | URL fields, `sourceNotes`, worksheet | Record visitor and historical sources plus research dates. |
| Hero image readiness | `heroImageUrl`, attribution manifest | Use a relevant V1-approved site image with complete provenance and license review. A placeholder is not launch-ready. |

### 4.2 Recommended Enriched MuseumSite content

| Content | Current field | Standard |
| --- | --- | --- |
| Visit duration | `visitDurationMinutes` | Use only an official recommendation or a defensible editorial estimate supported by research. The UI labels it as approximate. Leave empty rather than inventing precision. |
| Region | `region` | Populate separately from city where it improves location clarity or search consistency. |
| Status note | `statusNote` | Explain durable limitations or variability and direct visitors to current official details. Do not reproduce daily schedules. |
| Supplemental reference | `wikipediaUrl` | Use for background only, not current operations. |
| Source explanation | `sourceNotes` | Briefly identify the basis of the published summary and visitor guidance. |

### 4.3 Optional or conditional MuseumSite content

| Content | Current field | Standard |
| --- | --- | --- |
| Expected reopening | Reopening fields | Use only when an official source provides the date or wording. Never extrapolate. |
| Gallery imagery | `galleryImages` | Defer until gallery rendering and per-image attribution are approved. |
| Exact hours and admission prices | No dedicated fields | Do not add to durable narrative content for V1. Link to official current information instead. |

### 4.4 Unknown versus confirmed negative information

Use precise distinctions:

- “Accessibility information was not confirmed” means research did not establish current guidance.
- “The interior is not wheelchair accessible” is a negative factual claim and requires a reliable current source.
- `UNKNOWN` means the current public status could not be responsibly established.
- `CLOSED` means a reliable source affirmatively reports closure; it does not mean the museum happens to be closed today.
- An empty address means no reliable visitor address was recorded. It does not mean the site has no address.

Never convert missing information into a negative claim.

## 5. Research and source policy

### 5.1 Source hierarchy

Use sources in this order:

1. Official museum websites.
2. Official naval archives and preservation organizations.
3. Reliable historical institutions and publications, including national archives, recognized museums, scholarly works, and established heritage organizations.
4. Wikipedia as a supplementary source and a lead to stronger citations.

Search-engine snippets, unsourced aggregators, travel-list articles, social posts, and generated summaries are not evidence.

### 5.2 Verification standard

- Verify ordinary factual claims against at least one appropriate source from the highest available tier.
- Verify time-sensitive visitor claims against a current official source whenever possible.
- Verify superlatives, uniqueness claims, disputed dates, and unusually consequential historical claims against two reliable sources or omit/qualify the claim.
- Confirm that a source describes the same ship or site; similar names, reused ship names, and relocated vessels are common sources of error.
- Do not use an image, map listing, or absence of information as proof of access, preservation condition, or closure.

### 5.3 Recording sources and research dates

Use ISO dates (`YYYY-MM-DD`) in research records.

Use the current fields as follows:

- `officialWebsite`: stable official landing, visitor, or vessel page.
- `statusSourceUrl`: the exact page supporting the current `openStatus` value.
- `wikipediaUrl`: supplemental historical reference.
- `sourceNotes`: concise user-facing explanation of principal sources and when visitor information was researched.
- `statusUpdatedAt`: the date Warship Explorer last verified the status against the cited source, not the source's publication date.

The reusable worksheet in section 8 holds the fuller internal research trail. `sourceNotes` should not become an unstructured dump of every research step.

Suggested source-note pattern:

> Historical summary based on [institution/publication]. Visitor information checked against the official museum site on YYYY-MM-DD. Editorial summary by Warship Explorer; verify current access with the museum before traveling.

### 5.4 Facts and editorial writing

Separate the two during research:

- **Verified facts** include names, classifications, dates, dimensions, locations, access rules, and current status.
- **Editorial content** includes the wording and organization of `summary`, `overview`, `description`, and `whyVisit`.

Editorial content must be original but grounded in verified facts. It must not add unstated access promises, certainty, or promotional claims.

### 5.5 Conflicting sources

When reliable sources disagree:

1. Record each claim and source in the worksheet.
2. Prefer a relevant primary or specialist institutional source over a tertiary summary.
3. Prefer current official visitor information for current operations.
4. Do not average conflicting values or choose the more interesting claim.
5. If the conflict cannot be resolved, omit the detail or describe the uncertainty briefly and neutrally.
6. Mark the field as disputed so approval does not erase the unresolved issue.

### 5.6 Missing information

- Record which appropriate sources were checked and the date.
- Leave the product field empty or `UNKNOWN` when the fact cannot be established.
- Do not use “none,” “not accessible,” “closed,” or similar negative wording unless a source confirms it.
- Missing recommended or optional information may be accepted after research. Missing essential research work may not.

### 5.7 Copyright-safe writing

- Take factual notes first, then write original prose without looking line-by-line at the source.
- Do not copy or closely paraphrase museum descriptions, captions, guidebooks, or Wikipedia prose.
- Avoid distinctive marketing slogans and source-specific narrative structure.
- Use a short quotation only when necessary, clearly attributed, and legally appropriate.
- Facts may be summarized; source expression remains protected.

### 5.8 Time-sensitive visitor information

- Use official sources for status, closures, access restrictions, addresses, and accessibility guidance.
- Do not publish copied opening hours or admission prices in narrative fields; link to the official page.
- Do not infer a reopening date from construction progress, seasonal patterns, or third-party listings.
- Phrase visitor guidance as checked information, not a live guarantee.
- Encourage users to confirm current details before travel.

## 6. Status freshness policy

### 6.1 Meaning of status values

Apply `openStatus` separately to each entity:

- `OPEN`: A current official source indicates the site or specific ship is open for public visitation. A site's `OPEN` status does not prove every ship is open.
- `TEMPORARILY_CLOSED`: A current official source explicitly describes a temporary closure.
- `EXTERIOR_ONLY`: A reliable current source confirms that exterior viewing is available but interior public access is not.
- `MEMORIAL_ONLY`: The preserved object or location functions as a memorial/display rather than a boardable museum experience, supported by a reliable source.
- `CLOSED`: A reliable source affirmatively reports that public visitation has ended or the entity is closed indefinitely/permanently. Do not use for ordinary closed days or seasonal schedules.
- `UNKNOWN`: Current public access cannot be established, sources conflict, the source is stale, or only the broader site status is known.

Preservation status is separate from visitor status. A preserved vessel may be closed, and an open museum may contain a vessel that is not open internally.

### 6.2 Evidence required for non-UNKNOWN status

Every non-`UNKNOWN` value requires:

- `statusSourceUrl` pointing to the most direct official or authoritative evidence available.
- `statusUpdatedAt` recording when a researcher checked that evidence.
- `statusNote` when the enum alone could mislead, such as variable vessel access or seasonal operations.
- A worksheet entry containing the exact evidence and review date.

Expected reopening fields require an explicit official announcement. Omit them if the source says only “until further notice” or provides an estimate that is no longer current.

### 6.3 Freshness windows

- Treat 90 days as the normal maximum review interval for a non-`UNKNOWN` public-access status.
- Recheck every non-`UNKNOWN` launch record within 30 days before public launch.
- Perform a final spot-check within 7 days before launch for temporary closures, restoration work, seasonal access, or other records known to change quickly.
- If a status cannot be reverified, use `UNKNOWN` until evidence is restored. Do not preserve an old status merely because it was once correct.

These windows are editorial controls, not a promise of live accuracy. Pages should continue directing visitors to the official source before travel.

### 6.4 UNKNOWN as a verified research outcome

`UNKNOWN` is launch-acceptable when:

- Appropriate sources were checked.
- The review date and missing/conflicting evidence are recorded in the worksheet.
- No narrative field independently claims that the entity is open, closed, boardable, or inaccessible.
- The record still supplies the best reliable official link available.

## 7. Curated image policy

V1 uses official or curated images. User uploads remain outside Step 8.

### 7.1 Allowed rights categories

Images may be considered when they are:

- Public domain, with a reliable rights statement.
- CC0.
- CC BY, with complete attribution and compliance with the license version.

CC BY-SA requires separate review before use because adaptations and distribution may trigger share-alike obligations. It is not pre-approved by this standard.

Do not use images with no stated license, “all rights reserved” images without permission, search-result copies, editorial-use-only assets, or images whose creator/source cannot be established. An image being publicly visible does not make it reusable.

### 7.2 Suitable sources

Prefer:

- Official museum press or media collections with explicit reuse terms.
- Official naval, government, or national archive collections with item-level rights information.
- Wikimedia Commons file pages after checking the individual file's source and license.
- Original or commissioned work with written permission.

The hosting website is not the license. Review the specific image record and any jurisdiction-specific rights statement.

### 7.3 Required provenance

Before an image path replaces a placeholder, record:

- Creator or credited organization.
- Original image page or archive record URL.
- License or public-domain rights statement name.
- License or rights statement URL.
- Changes, including crop, rotation, color adjustment, or removal of elements; use “none” if unchanged.
- Retrieval date in `YYYY-MM-DD` form.
- Local asset path and associated entity slug.

For CC BY assets, the required credit must also be visible to users in an appropriate page or site credit surface. Recording it only in a repository manifest is not sufficient when the license requires public attribution.

### 7.4 Static attribution manifest

Use a small version-controlled static manifest rather than adding image-credit columns to the Prisma schema. The proposed future location is `content/image-attributions.json`, keyed by local asset path.

Proposed shape:

```json
{
  "/images/ships/example-ship/hero.webp": {
    "entityType": "ship",
    "entitySlug": "example-ship",
    "creator": "Creator name",
    "sourceUrl": "https://example.org/original-image-record",
    "licenseName": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "changes": "Cropped to 16:9; no other changes.",
    "retrievedAt": "YYYY-MM-DD"
  }
}
```

The manifest and any visible credit treatment belong to the later curated-imagery implementation phase. Do not create entries for unselected images or download assets during standards work.

### 7.5 Local asset handling

- Prefer local optimized assets for the small V1 catalog.
- Suggested paths are `public/images/ships/<slug>/hero.webp` and `public/images/sites/<slug>/hero.webp`.
- Use lowercase slug-based names and a consistent hero crop near 16:9.
- Preserve sufficient resolution for the existing large hero layout without committing unnecessarily large files.
- Never upscale a poor source or crop away the subject merely to satisfy a fixed ratio.
- Retain `/placeholder-ship.svg` and `/placeholder-site.svg` as technical fallbacks, but do not classify a placeholder record as launch-ready.

## 8. Reusable research worksheet

Copy this template for each Ship or MuseumSite during Step 8.3. One worksheet may be maintained in an approved research artifact or pull-request description; do not place unreviewed factual claims directly into seed data.

```markdown
# Record research: <canonical name>

## Record control

- Entity type: Ship | MuseumSite
- Canonical slug:
- Associated MuseumSite or Ships:
- Researcher:
- Initial research date: YYYY-MM-DD
- Last review date: YYYY-MM-DD
- Research state: Not started | In progress | Ready for editorial review | Approved

## Verified facts

| Claim or field | Verified value | Source tier | Source URL | Checked YYYY-MM-DD | Notes |
| --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |

## Time-sensitive visitor information

| Field | Proposed value | Exact supporting evidence | Official source URL | Checked YYYY-MM-DD | Freshness/recheck note |
| --- | --- | --- | --- | --- | --- |
| openStatus |  |  |  |  |  |
| statusNote |  |  |  |  |  |
| expected reopening |  |  |  |  |  |
| address |  |  |  |  |  |
| accessibility |  |  |  |  |  |
| visit duration |  |  |  |  |  |

## Editorial drafts

- Summary:
- Overview or site description:
- Why Visit (Ship only):
- History (Ship only):
- Technical facts selected (Ship only):
- Visitor notes or visitor information:
- Source-notes draft:

For each draft, confirm:

- [ ] Original wording, not copied or closely paraphrased.
- [ ] Every factual statement is represented in Verified facts.
- [ ] No unsupported access, accessibility, status, or reopening claim.
- [ ] Casual visitors can understand the wording.

## Unknown, missing, or disputed information

| Field or question | UNKNOWN / missing / disputed | Sources checked | Decision and rationale |
| --- | --- | --- | --- |
|  |  |  |  |

## Source inventory

| Source title/organization | Tier | URL | Used for | Retrieved YYYY-MM-DD |
| --- | --- | --- | --- | --- |
|  |  |  |  |  |

## Image candidate and rights review

- Candidate image URL:
- Creator:
- Original source URL:
- License or rights statement:
- License URL:
- Intended crop/changes:
- Retrieved: YYYY-MM-DD
- Rights state: Not researched | Rejected | Separate review required | Approved
- Proposed local path:

## Essential-field check

Common:

- [ ] Canonical name and slug verified.
- [ ] Entity relationships verified.
- [ ] Summary meets the standard.
- [ ] Source coverage and research dates recorded.
- [ ] Status is verified with source/date or deliberately UNKNOWN.
- [ ] No narrative contradicts UNKNOWN status.
- [ ] Hero image and attribution approved, or explicitly pending imagery phase.

Ship:

- [ ] Type and country/nation verified.
- [ ] Why Visit explains in-person value.
- [ ] Visitor notes avoid unsupported access promises.

MuseumSite:

- [ ] Location and coordinates verified as the site/POI.
- [ ] Description and ships present verified.
- [ ] Official visitor link and address researched.
- [ ] Accessibility research outcome recorded without unsupported negative claims.

## Readiness decision

- Missing essential fields:
- Recommended fields intentionally omitted:
- Outstanding factual disputes:
- Status recheck due:
- Image/license work remaining:
- Approval state: Not ready | Content ready, image pending | Ready for final QA | Launch-ready
- Reviewer and date:
```

## 9. Launch and expansion catalog policy

- The existing 9 Ships and 7 MuseumSites remain Enriched.
- New public records may be Basic after meeting section 2.3 and passing a controlled research, review, implementation, and verification batch.
- A researched and documented `UNKNOWN` value is acceptable when information cannot be responsibly established.
- Basic placeholders are deliberate technical fallbacks. They do not qualify a record as Enriched or satisfy Enriched image readiness.
- Map markers continue to represent MuseumSites/POIs, never individual Ships. Shared sites must be reused rather than duplicated.
- Catalog waves and the 49-Ship/37-site checkpoint are implementation milestones, not collection limits. Worldwide discovery continues without an arbitrary numerical ceiling.
- Eligible vessel types remain those established by `docs/PRD_EN.md`; Basic does not narrow the PRD.

This policy protects Discovery First: map, search, site cards, and Random Discovery may expose any current record. Basic records therefore need useful summaries and honest unknowns even when optional narrative sections are absent.

## 10. Approval and QA checklist

Before approving a record:

- [ ] Essential fields meet the approved Basic or Enriched entity standard.
- [ ] Facts are traceable to the worksheet.
- [ ] Editorial text is original and visitor-oriented.
- [ ] For an Enriched Ship, Why Visit is experiential rather than a historical duplicate; a Basic Ship may omit it.
- [ ] Status fields follow the freshness policy.
- [ ] Unknowns are not presented as confirmed negatives.
- [ ] Official and status URLs resolve to the intended entity and information.
- [ ] Time-sensitive claims have research dates.
- [ ] Enriched image rights and attribution are approved, or a Basic record uses the approved entity placeholder.
- [ ] Relationships, Unicode, names, and slugs are correct.
- [ ] The rendered page is reviewed at mobile and desktop sizes during final QA.

## 11. Implementation support and boundaries

The two tiers fit the current Prisma schema. Nullable class and launch-year facts must remain nullable in Seed and controlled-insertion types; `typeLabel` carries precise vessel terminology when the existing enum is broader. Approved alternate names may support recognition and ASCII search without changing the displayed Unicode name.

Basic insertions require a separate allowlisted, transactional updater with deterministic identity, duplicate and relationship checks, pre-update snapshots, project-identity verification, readback, isolation checks, and zero-write idempotent reruns. The full development Seed is not an expansion mechanism because it also manages demonstration community data.

Do not add a tier column, CMS, search service, dependency, or schema migration without a separately demonstrated need. Do not populate `galleryImages` unless gallery rendering and attribution are separately approved.

## 12. Decisions for later Step 8 phases

The standards leave these implementation choices for explicit approval when the relevant phase begins:

- Where completed per-record worksheets will live and who approves them.
- Who owns the scheduled status review before launch and the continuing review cadence after launch.
- Whether editorial visit-duration estimates are allowed when no official recommendation exists, and what evidence is sufficient.
- How visible CC BY credits will appear on Ship and MuseumSite pages.
- Who performs the separate license/obligation review before any CC BY-SA asset is accepted.
- Whether plain-text URLs in `sourceNotes` are sufficient for V1 or need a small linked-source presentation improvement.
