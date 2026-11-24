# Global Catalog Expansion — Batch 2 research and production readiness

Status: Ready for editorial review and a separately authorized insertion; no database write is authorized

Research date: 2026-11-23

Structured manifest: [`batch-2-manifest.json`](./batch-2-manifest.json)

Canonical insertion payload: [`prisma/catalog-insertion-batch-2.ts`](../../../../prisma/catalog-insertion-batch-2.ts)

## Batch selection

Batch 2 proposes 15 original preserved Ships across seven countries, 11 new MuseumSites, and reuse of the existing Maritiman record. The selection favors current official institutional evidence, shared locations, historically significant vessels, and a manageable exception set. It does not establish a worldwide catalog ceiling or change the eligibility of candidates outside this batch.

| Country | Ships | MuseumSite result |
| --- | --- | --- |
| United States | USS Alabama (BB-60), USS Drum (SS-228), USS Yorktown (CV-10), USS Laffey (DD-724), USS Intrepid (CV-11), USS Growler (SSG-577) | Three new shared sites: USS Alabama Battleship Memorial Park, Patriots Point, and Intrepid Museum |
| France | Le Redoutable (S611), Maillé-Brézé (D627) | Two new sites: La Cité de la Mer and Maillé-Brézé Naval Museum |
| Germany | U-995 | One new site: Laboe Naval Memorial and Technical Museum U-995 |
| Sweden | Vasa, HSwMS Nordkaparen | One new site: Vasa Museum; reuse existing Maritiman without updating it |
| United Kingdom | HMS Caroline, HMS Alliance | Two new sites: Royal Navy Museums: HMS Caroline and Royal Navy Museums: Submarines |
| India | INS Kursura (S20) | One new site: INS Kursura Submarine Museum |
| Greece | Georgios Averof | One new site: Hellenic Maritime Heritage Park |

Expected plan: **11 MuseumSite inserts + 15 Ship inserts = 26 inserts, 0 updates, 0 deletes**. The existing `maritiman` MuseumSite is resolved by slug and remains outside the insert payload.

## Status findings

Status is entity-specific and dated 2026-11-23. Museum operation was not automatically inherited by a Ship.

| Finding | Records | Evidence outcome |
| --- | --- | --- |
| `OPEN` with current official evidence | 10 new sites and 12 Ships | Current operator pages publish ordinary visitor operation or explicitly include the named vessel. Route, capacity, ticket, maintenance, tide, and accessibility caveats remain in source notes. |
| `TEMPORARILY_CLOSED` | HSwMS Nordkaparen | Maritiman says regular visits are seasonally closed and announces reopening on 2027-03-26. Off-season pre-booked activities are not treated as regular admission. The existing Maritiman record is not changed. |
| `UNKNOWN` | USS Drum, INS Kursura, INS Kursura Submarine Museum | Identity and preservation are verified, but a sufficiently fresh, vessel-specific official operating statement was not found. No current access claim is inferred. |

Important refreshes:

- Patriots Point's current hours page expressly includes both USS Yorktown and USS Laffey in admission. This supersedes the inventory's older USS Laffey maintenance-closure evidence.
- Vasa is publicly viewable inside the museum but is not boardable. `OPEN` describes the museum display, not onboard access.
- Georgios Averof has current published hours, while the surrounding heritage-park area has active construction restrictions and other vessels may be closed.
- Le Redoutable excludes children under five from the submarine route and has physical-access limitations. Growler also has height, hatch, and capacity restrictions. These limitations do not turn the verified attraction status into a promise of access for every visitor.

## Identity, authenticity, and classification

- All 15 candidates are authentic surviving original vessels. U-995 and HMS Caroline are restored originals with continuous historical identity; Vasa is a substantially original archaeological vessel under ongoing conservation. None is a modern replica.
- `USS Yorktown (CV-10)` uses a hull-qualified name and slug to avoid confusion with CV-5.
- `INS Kursura (S20)` follows the spelling used by India's Press Information Bureau. The Visakhapatnam district page uses `INS Kurusura`; that form remains a searchable alternate name.
- `Georgios Averof` is classified as an armoured cruiser. The traditional translated title “Battleship Georgios Averof” remains an alternate name rather than a technical type.
- `Maillé-Brézé` maps to Prisma `DESTROYER` with the precise visitor-facing label `T 47-class destroyer escort`.
- `Vasa` maps to the existing `SAILING_WARSHIP` enum and is described as a seventeenth-century sailing warship.
- HSwMS Nordkaparen reuses Maritiman. The Batch 2 payload does not update the existing MuseumSite or HSwMS Småland.

No duplicate ID, slug, normalized name, hull identity, or site relationship was found against the Batch 1 catalog baseline.

## Coordinate QA

Markers remain MuseumSite-level POIs. Coordinates are six-decimal points for the operator address, entrance, museum building, preserved-ship footprint, or the immediate visitor footprint where a site is centered on one ship.

| New MuseumSite | Coordinate | Verified footprint | Provenance |
| --- | --- | --- | --- |
| USS Alabama Battleship Memorial Park | `30.684373, -88.015316` | Park footprint at 2703 Battleship Parkway | Operator address; OpenStreetMap way `40425592` |
| Patriots Point | `32.790528, -79.905592` | Museum footprint at 40 Patriots Point Road | Operator address; OpenStreetMap way `38978420` |
| Intrepid Museum | `40.764597, -73.999597` | Museum footprint at Pier 86 | Operator directions; OpenStreetMap way `265357846` |
| La Cité de la Mer | `49.646626, -1.617308` | Museum footprint at the former terminal | Operator address; OpenStreetMap way `700694503` |
| Maillé-Brézé Naval Museum | `47.206707, -1.571657` | Preserved-ship footprint at 105 Quai de la Fosse | Operator address; OpenStreetMap way `97962232` |
| Laboe Naval Memorial and U-995 | `54.412343, 10.228934` | U-995 museum footprint | Operator address; OpenStreetMap way `109998388` |
| Vasa Museum | `59.328145, 18.091368` | Museum building at Galärvarvsvägen 14 | Operator address; OpenStreetMap way `27288534` |
| Royal Navy Museums: HMS Caroline | `54.613890, -5.902594` | Visitor footprint at Alexandra Dock | Operator directions; OpenStreetMap way `158101610` |
| Royal Navy Museums: Submarines | `50.787929, -1.122823` | Museum footprint at Haslar Road | Operator address; OpenStreetMap way `154894510` |
| INS Kursura Submarine Museum | `17.717086, 83.329812` | Museum footprint on R.K. Beach Road | Government location; OpenStreetMap way `635582175` |
| Hellenic Maritime Heritage Park | `37.933789, 23.683856` | Georgios Averof visitor footprint | Hellenic Navy access directions; OpenStreetMap way `173083129` |

All points are within valid coordinate bounds. No individual Ship creates an additional map marker.

## Exception-only editorial review

1. **Three `UNKNOWN` records.** USS Drum and the INS Kursura Ship/site pair meet identity, preservation, association, source, and location requirements, but not the freshness threshold for a current access claim. Publishing them as Basic records with `UNKNOWN` is consistent with the approved standard.
2. **Laboe postal-code conflict.** The operator's hours page shows `24234`, while its current FAQ, contact page, and several other operator documents show `24235`. The payload uses `24235` and preserves the discrepancy in source notes.
3. **Status freshness.** Every non-`UNKNOWN` status is tied to a reviewed official URL. If insertion is delayed beyond the normal 90-day window, all operational evidence should be refreshed, especially Maritiman's seasonal closure and date-specific calendars.
4. **No site inheritance.** USS Drum remains `UNKNOWN` even though its park is `OPEN`; Vasa's `OPEN` means viewable museum display; the heritage park's status does not imply access to Protefs, Olympias, or construction areas.
5. **Deferred candidates.** Wilhelm Bauer is deferred pending clearer current visitor-operation evidence. HDMS Peder Skram and HDMS Sælen are deferred because current opening and location evidence needs further reconciliation. ROKS Seoul is deferred for deeper local-language route and access verification. U.S. Brig Niagara remains excluded under the approved authenticity policy.

No schema, rendering, data-model, coordinate-storage, or new dependency change is required.

## Source coverage

Every proposed record has at least one official operator, government, naval, or national-museum source. Exact URLs and review dates are in the manifest. Principal source groups are:

- USS Alabama Battleship Commission for Alabama, Drum, address, and park operation.
- Patriots Point for Yorktown, Laffey, current admission, address, and association.
- Intrepid Museum for Intrepid, Growler, Pier 86, current operation, and entry restrictions.
- La Cité de la Mer and Maillé-Brézé's operator for the French records.
- Deutscher Marinebund for U-995 history, restoration, address, and operation.
- Vasa Museum and Maritiman for the Swedish records.
- Royal Navy Museums for HMS Caroline and HMS Alliance.
- Government of India Press Information Bureau and Visakhapatnam District for INS Kursura.
- Hellenic Navy for Georgios Averof and the heritage park.
- OpenStreetMap provides coordinate geometry only; official sources establish identity and visitor location.

Summaries are original Warship Explorer copy and avoid copying operator descriptions.

## Production readiness

The production payload uses the existing insertion types, deterministic-ID helpers, explicit Batch 2 allowlist, placeholders, status-evidence validation, exact Decimal normalization, collision checks, existing-site reuse, and transaction protections. No insertion-system redesign is needed.

Acceptance expectations:

- baseline: 20 Ships and 11 MuseumSites;
- first-run plan: 15 Ship inserts and 11 MuseumSite inserts;
- no existing-record update, including Maritiman;
- no delete;
- simulated Prisma Decimal readback: zero planned writes;
- remote preflight only against Supabase project `ddsyfvmbxowseykvyozf`;
- production write remains prohibited until separately authorized.
