# Step 8.4.1 — Curated Hero Image Research and Licensing Audit

- Review date: 2026-11-21
- Scope: the existing 9 Ships and 7 MuseumSites only
- State: research and editorial review complete; approved for Step 8.4.2 implementation
- Structured manifest: [`image-candidates.json`](image-candidates.json)

No image was downloaded, transformed, added to `public/`, or written to Seed or Supabase during this audit. File-level rights information was checked on the individual Wikimedia Commons record and, where present, against the linked original source credit. Wikimedia hosting alone was not treated as proof of reuse rights.

Subsequent editorial review approved the 12 Public Domain, CC0, and CC BY candidates and conditionally approved the four CC BY-SA candidates provided the implementation preserves attribution, change notices, license versions, and ShareAlike terms. The classifications below record the original research-gate outcome.

## Coverage and classification

| Entity | Type | Candidate | License | Classification | Main implementation note |
| --- | --- | --- | --- | --- | --- |
| USS Salem | Ship | [Uss-salem-2024-2 cropped.png](https://commons.wikimedia.org/wiki/File:Uss-salem-2024-2_cropped.png) | CC BY 4.0 | **Approved candidate** | Modern preserved-ship view; crop from 4:3 and visibly credit GeoyRyan. |
| United States Naval Shipbuilding Museum | MuseumSite | [USS Salem museum.jpg](https://commons.wikimedia.org/wiki/File:USS_Salem_museum.jpg) | Public domain (PD-self) | **Approved candidate** | Near-16:9 site-establishing view; credit Sswonk as a courtesy. |
| USS Massachusetts | Ship | [USS Massachusetts, Battleship Cove, Fall River, MA.jpg](https://commons.wikimedia.org/wiki/File:USS_Massachusetts,_Battleship_Cove,_Fall_River,_MA.jpg) | CC BY-SA 4.0 | **Needs review** | Strong modern identity and resolution; share-alike approval is required before cropping. |
| USS Lionfish | Ship | [USS Lionfish Fall River 07172019.jpg](https://commons.wikimedia.org/wiki/File:USS_Lionfish_Fall_River_07172019.jpg) | CC BY-SA 4.0 | **Needs review** | Verified preserved submarine, but the source is very wide and share-alike applies. |
| USS Joseph P. Kennedy Jr. | Ship | [Joseph P. Kennedy on 2 Oct 2017.jpg](https://commons.wikimedia.org/wiki/File:Joseph_P._Kennedy_on_2_Oct_2017.jpg) | CC BY 2.0 | **Approved candidate** | Modern preserved-ship view; crop from 4:3 and credit Bob Capra. |
| Battleship Cove | MuseumSite | [Battleship Cove.JPG](https://commons.wikimedia.org/wiki/File:Battleship_Cove.JPG) | CC BY 3.0 | **Approved candidate** | Wide collection context; the 2007 date must not imply current operations. |
| HMS Belfast | Ship | [2026-08-03 - HMS Belfast - 25.jpg](https://commons.wikimedia.org/wiki/File:2026-08-03_-_HMS_Belfast_-_25.jpg) | CC BY 4.0 | **Approved candidate** | Current preserved-ship identity; credit jeremySO and record the crop. |
| HMS Belfast | MuseumSite | [Tower Bridge and HMS Belfast.png](https://commons.wikimedia.org/wiki/File:Tower_Bridge_and_HMS_Belfast.png) | CC BY 4.0 | **Approved candidate** | Distinct waterfront/landmark setting; credit Hayden Soloviev. |
| HMS Victory | Ship | [HMS Victory (47254969341).jpg](https://commons.wikimedia.org/wiki/File:HMS_Victory_(47254969341).jpg) | CC0 1.0 | **Approved candidate** | High-resolution preserved-ship photograph; verify the chosen crop does not overstate current restoration appearance. |
| Portsmouth Historic Dockyard | MuseumSite | [Victory Gate, HMNB Portsmouth.jpg](https://commons.wikimedia.org/wiki/File:Victory_Gate,_HMNB_Portsmouth.jpg) | CC BY 2.0 | **Approved candidate** | Entrance/setting image distinct from Victory; credit Thomas from Switzerland. |
| Mikasa | Ship | [Battleship Mikasa park.jpg](https://commons.wikimedia.org/wiki/File:Battleship_Mikasa_park.jpg) | Public domain (PD-self) | **Approved candidate** | Correct preserved ship; 1600-pixel width is adequate but should not be upscaled aggressively. |
| Mikasa Park | MuseumSite | [Mikasa Park.jpg](https://commons.wikimedia.org/wiki/File:Mikasa_Park.jpg) | CC0 1.0 | **Approved candidate** | Modern park context, distinct from the ship photograph. |
| Aurora | Ship | [Navy Day, Saint Petersburg, Russia - 48513609036.jpg](https://commons.wikimedia.org/wiki/File:Navy_Day,_Saint_Petersburg,_Russia_-_48513609036.jpg) | CC BY 2.0 | **Approved candidate** | High-resolution exterior identity; credit Ninara and do not imply event decoration is permanent. |
| Aurora Museum Ship | MuseumSite | [Navy Day, Saint Petersburg, Russia - 48513613216.jpg](https://commons.wikimedia.org/wiki/File:Navy_Day,_Saint_Petersburg,_Russia_-_48513613216.jpg) | CC BY 2.0 | **Approved candidate** | Wider Neva setting, distinct from the ship candidate; same event caveat. |
| HSwMS Småland | Ship | [Smaland W Göteborg 22-07-2022 (1).jpg](https://commons.wikimedia.org/wiki/File:Smaland_W_G%C3%B6teborg_22-07-2022_(1).jpg) | CC BY-SA 3.0 | **Needs review** | Correct modern preserved ship; separate share-alike approval and crop review required. |
| Maritiman | MuseumSite | [Maritiman July 2025 01.jpg](https://commons.wikimedia.org/wiki/File:Maritiman_July_2025_01.jpg) | CC BY-SA 4.0 | **Needs review** | Excellent wide collection setting; separate share-alike approval required. |

## Counts and license distribution

- **Approved candidate:** 12
- **Needs review:** 4
- **Blocked:** 0

License distribution:

- Public domain via verified rights-holder dedication: 2
- CC0 1.0: 2
- CC BY 2.0: 4
- CC BY 3.0: 1
- CC BY 4.0: 3
- CC BY-SA 3.0: 1
- CC BY-SA 4.0: 3

The four Needs Review records are USS Massachusetts, USS Lionfish, HSwMS Småland, and Maritiman. Their identity and source quality are supported; the exception is the project policy requiring a separate decision before accepting CC BY-SA and distributing cropped or reformatted derivatives.

## Rights and attribution findings

- The two public-domain files are not approved merely because Commons labels them public domain. Their file records state that the named rights holder released the self-published work worldwide: Sswonk for the museum-site view and nattou for the Mikasa view. The individual Commons licensing section remains the recorded rights statement URL.
- Both CC0 files have file-level CC0 1.0 dedications and do not require attribution, though a courtesy credit is recommended for consistent provenance.
- Every CC BY candidate requires creator credit, the license name and link, a source link, and an indication that the local hero was cropped, resized, or converted to WebP.
- The Flickr-derived Commons records used here carry completed Commons license-review metadata. The manifest preserves both the Commons file record and the linked original Flickr source when it was exposed by the record.
- No museum or tourism promotional image without an explicit reusable license was accepted.

## Suitability and quality exceptions

- USS Lionfish is a 5238 × 1770 panorama. A 16:9 crop may remove substantial bow or stern context; implementation should preview the crop before approval and keep the placeholder if the vessel cannot remain legible.
- Mikasa is the smallest approved source at 1600 × 1065. It is adequate for a conventional web hero but should not be upscaled for unusually dense or full-screen presentation.
- Battleship Cove's selected collection view dates from 2007. It is suitable as durable site context but must not be used as evidence of current opening, access, or exact present-day layout.
- The two Aurora photographs were made during Navy Day 2019. They show the preserved vessel and its Neva setting, but event flags or temporary surroundings must not be described as permanent museum presentation.
- The HMS Victory source dates from 2019. Before final crop approval, compare it with the current conservation presentation so the hero does not suggest that restoration scaffolding, mast condition, or visitor routes are unchanged.
- No candidate has a visible watermark according to its file record. Pixel-level crop and compression QA remains an implementation task because no asset was downloaded during this phase.

## Recommended implementation approach

### Local paths

Use the existing convention without adding schema fields:

- `public/images/ships/<slug>/hero.webp`
- `public/images/sites/<slug>/hero.webp`

Keep one normalized, lowercase slug-based hero path per record. Retain the original source dimensions in the research manifest, convert locally to an optimized WebP, and record the exact crop/resize/conversion. Do not upscale the Mikasa source or force a destructive Lionfish crop.

### Static attribution manifest

Create `content/image-attributions.json` during implementation, keyed by the public path. Each selected entry should contain:

```json
{
  "/images/ships/example/hero.webp": {
    "entityType": "ship",
    "entitySlug": "example",
    "creator": "Creator name",
    "sourcePageUrl": "https://commons.wikimedia.org/wiki/File:Example.jpg",
    "originalSourceUrl": "https://original.example/item-or-null",
    "licenseName": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "attributionText": "Example — Creator, CC BY 4.0, via Wikimedia Commons.",
    "changes": "Cropped to 16:9, resized, and converted to WebP.",
    "retrievedAt": "YYYY-MM-DD"
  }
}
```

Do not copy all research-only suitability notes into the production manifest. Keep the production manifest limited to durable provenance and compliance data.

### Visible credit UI

For CC BY and any separately approved CC BY-SA image, render a short, keyboard-accessible credit immediately below the hero or in a clearly labeled image-credit disclosure:

`Photo: <creator> · <license>`

Link the creator/source portion to the individual file page and the license portion to the license deed. Do not rely on hover text alone. Public-domain and CC0 credits are not legally required by these records, but displaying the same compact provenance treatment is recommended for consistency.

## Exception review decisions

1. The four CC BY-SA candidates were conditionally approved for adapted use under their original ShareAlike license versions, with visible attribution and recorded modifications.
2. USS Lionfish's panoramic source was approved only if implementation preserves the submarine silhouette rather than forcing a destructive crop.
3. The 2019 HMS Victory image was accepted with its photo date retained so it is not presented as evidence of current conservation conditions.
4. The two Navy Day Aurora images were accepted with their photo date and provenance retained; the event presentation must not be described as permanent.

## Verification checklist

- [x] All 9 Ships and 7 MuseumSites are represented exactly once.
- [x] Ship and associated MuseumSite candidates are distinct.
- [x] Every candidate has an individual file record and original asset URL.
- [x] Creator, license name/version, license URL or public-domain rationale, dimensions, and review date are recorded.
- [x] Required attribution text and transformation conditions are recorded.
- [x] CC BY-SA candidates retain their original research classification and subsequent conditional approval is documented.
- [x] No image with uncertain rights is classified as approved.
- [x] No image was downloaded or added to the application.
- [x] Images and coordinate QA remain separate implementation work.
