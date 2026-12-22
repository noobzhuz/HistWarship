# Warship Explorer V2 — Product requirements

[中文](PRD_V2_CN.md) · [V2.1 engineering plan](V2_1_IMPLEMENTATION_PLAN.md)

## 1. Scope and authority

V1 helps visitors discover preserved warships and museums worldwide. V2 lets them build personal collections, keep a history of visits, personalize the map and participate in Community under a consistent public identity.

Sections 1–6 specify approved scope unless marked **Proposed**, **Preferred** or **Example**. Section 7 lists open decisions. The English and Chinese documents use the same section numbers. These decisions supersede conflicting future plans in [V1](PRD_EN.md). Preserve V1 history, [content standards](CONTENT_STANDARDS.md), catalog eligibility, existing records, associations and image credits. No catalog expansion in V2.

Keep discovery welcoming to casual visitors. Guests can browse, search both ships and museums, and read Community. Require sign-in for personal changes, posting, commenting, uploading and submitting edits as those capabilities ship. No ratings or popularity rankings.

## 2. Roadmap

| Phase | Priority | Scope |
| --- | --- | --- |
| V2.1 | P0 | Profiles and accounts, including avatars |
| V2.2 | P0 | Personal collections and visit tracking |
| V2.3 | P0 | Personalized map |
| V2.4 | P1 | Photography uploads, post images, likes, reply notifications, notification center, Community improvements and links from visits to Trip Reports |
| V2.5 | P1 | Content contributions and corrections, museum information updates, moderation improvements and visual identity refinement |
| After V2 | — | SEO, search engine indexing and public promotion |
| V3 | — | Localization, multilingual support, following and the social graph |

V2.4 and V2.5 need further product discussion. Defer their details, schemas and implementation. Keep the [Airbnb-inspired Community exploration layout](future-community-exploration.md) as an independent idea without a release commitment.

## 3. V2.1 — Profiles and accounts

### 3.1 Identity and completion

- **Username** uniquely identifies a public account, case-insensitively, at `/u/{username}`. **Display Name** is the primary visible author name, supports Unicode and need not be unique.
- Offer profile completion to new members and existing members without a username. Preserve sign-in, Auth identities, profiles, existing public names, contributions and ownership. Keep a safe author fallback for incomplete accounts. Never publish authentication email or derive a username from it.
- **Proposed** limits are 3–24 ASCII letters, digits or underscores for Username, 50 characters for Display Name and 300 for Bio.

### 3.2 Avatars

Generate initials on a deterministic soft background. Allow authenticated owners to upload, replace and remove their own image and restore the generated default. Account for storage, transfer and cleanup of superseded or removed files.

**Proposed** defaults are JPEG, PNG or WebP originals up to 5 MB, square cropping with circular preview, server validation, safe decoding with dimension limits and normalized 512×512 WebP output stripped of unnecessary metadata including GPS. **Preferred** storage is Supabase Storage. Reuse processing utilities where practical. General photography waits for V2.4.

### 3.3 Profile and navigation

Show avatar, Display Name, @Username, Bio and optional join date subject to §3.4. Owners have Edit Profile, Settings and View as public. Link Community authors to their profiles as usernames become available.

| Surface | Progressive destinations |
| --- | --- |
| Profile | Overview, Favorites, Want to Visit, Visited, My Map, Posts, Comments |
| Avatar dropdown | My Profile, Favorites, Want to Visit, Visited, My Map, Notifications, Settings, Log out |
| Settings | Edit Profile, Privacy, Account |

V2.1-B.2 retires My Activity. Profile opens the owner profile or username setup. Owners retain Posts, Comments, private Responses and Settings. Keep Log out separate until the avatar dropdown ships. Keep desktop and mobile navigation accessible. Expose only functional destinations with real data. Never invent counts.

The full-width horizontal banner holds the avatar and identity at bottom left. Below it, place vertical navigation on the left and content on the right. Use compact tabs on mobile. Owners can choose, reposition vertically or remove a credited catalog ship photograph. Save a 0–100% vertical position, centered by default. A navy banner replaces unavailable covers. Covers are public and independent of personal collections.

Use an independent GitHub-style settings layout with vertical navigation and editable content. Keep the existing reserved username rules and one-time claim. Legacy bios remain private until explicitly published. Show public join dates by month and year only.

### 3.4 Privacy and public preview

Visibility has two levels, **Public** and **Only me**. Each configurable item has its own control as its feature ships.

| Default | Items | Control |
| --- | --- | --- |
| Public | Username, Display Name, avatar | Public identity |
| Public | Bio, join date, profile post listing, profile comment listing | Independently configurable |
| Only me | Favorites, Want to Visit, Visited, specific visit dates, personal notes, personal map, exploration statistics | Independently configurable |
| Only me | Visit history | Private by default, see §7 for sharing granularity |
| Always private | Authentication email, secrets, private account data | Never publishable |

- Apply the most restrictive applicable rule to details. Sharing Visited can reveal entities while withholding individual visits, dates and notes. Sharing aggregate statistics can reveal totals while records stay private. A public map also requires permission for each contributing collection (§5.5).
- Hiding either profile listing leaves published contributions visible in Community. Public listings must respect Community visibility.
- Enforce permissions server-side in database queries, Server Components, APIs and Server Actions. Omit private data from serialized responses, metadata, map payloads and shared caches. Client-side hiding is insufficient. View as public must match anonymous access.

## 4. V2.2 — Collections and visits

### 4.1 Independent states

Ships and MuseumSites are equal, independent targets. Favorite and Want to Visit toggle independently. Visited means at least one visit record exists for that entity. All eight combinations are valid. A favorite can be visited and still be on the return-trip list. Recording visits leaves both toggles intact. Clearing either toggle preserves all visits.

### 4.2 Detail pages and history

- On both detail pages offer Favorite / Favorited, Want to Visit and Mark as Visited / Visited. Guests attempting an action get a compact sign-in flow. Preserve the destination when supported by Auth.
- Show history and allow adding another visit, editing and deleting one record at a time. Every visit is independent, even on the same day. Dates and personal notes are optional, including for historical visits with unknown dates. Removing the last record clears Visited.
- Defer visit photographs and linked Community Trip Reports beyond V2.2.

### 4.3 Associated visits

When logging a museum, let the visitor explicitly select any subset of its ships. When logging a ship, offer its museum as an explicit choice. Never mark related entities automatically or propagate Favorite or Want to Visit. Removing one record must never silently delete another.

**Proposed** grouping uses an optional shared trip identifier on independent visit records. Grouping conveys context only.

### 4.4 Collection management and statistics

Give Favorites, Want to Visit and Visited consistent All / Ships / Museums tabs, search, country filtering, ship-type filtering where applicable, relevant date sorting and list/grid views. Visited opens each entity’s full history including repeat visits for the owner.

Track unique ships visited, unique museums visited, total ship visits, total museum visits and countries explored separately. Repeat visits increase totals without inflating unique counts. Keep results consistent after adds, edits and deletions. Apply statistics visibility independently.

## 5. V2.3 — Personalized map

### 5.1 Map and filters

Reuse the global Leaflet map with one marker per MuseumSite. Retain coordinates, associations, low-zoom clustering, label collision avoidance, marker selection, deep links, Back/Forward restoration and responsive behavior. Guests keep the public discovery map. My Map opens the existing map in **Marked** mode.

Choose exactly one mode at a time. Evaluate permitted direct site and associated ship states together.

| Mode | Matching MuseumSites |
| --- | --- |
| All | Every site |
| Marked | Any of the three states |
| Favorites | Site or any ship is a favorite |
| Want to Visit | Site or any ship is marked Want to Visit |
| Visited | Site or any ship has a visit record |

### 5.2 Aggregation

Filter by privacy first. For each state independently, use the logical OR of the site and every visible associated ship. This is presentation only. Never create, modify or delete records through aggregation. Clusters count matching sites once each, regardless of ship count.

**Example** — Battleship Cove is Visited. USS Massachusetts is Favorite and Visited. USS Lionfish is Want to Visit. The marker has all three states and matches all five modes. The site itself remains Visited only.

### 5.3 Approved marker design

Shape encodes Favorite. Color encodes visit intent and history. Gold is `#FFBF00`, Deep Sky Blue is `#00BFFF`, Emerald Green is `#10B981`. All personalized markers have Dark Navy `#0F172A` outlines. The table uses 1 for true and 0 for false.

| State | Favorite | Want to Visit | Visited | Appearance |
| --- | --- | --- | --- | --- |
| 1 | 0 | 0 | 0 | Existing V1 marker unchanged |
| 2 | 0 | 1 | 0 | Blue flag `#00BFFF` |
| 3 | 0 | 0 | 1 | Green flag `#10B981` |
| 4 | 0 | 1 | 1 | Flag, left `#00BFFF`, right `#10B981` |
| 5 | 1 | 0 | 0 | Gold star `#FFBF00` |
| 6 | 1 | 1 | 0 | Blue star `#00BFFF` |
| 7 | 1 | 0 | 1 | Green star `#10B981` |
| 8 | 1 | 1 | 1 | Star, left `#00BFFF`, right `#10B981` |

Split states 4 and 8 vertically into equal halves with a sharp boundary. No gradients, stacked badges or overlapping personal icons. Keep dimensions, anchors, outlines and visual weight consistent and visible over land and water. **Preferred** format is lightweight SVG. Provide accessible labels, informative tooltips, a compact legend and non-color ways to identify each state.

### 5.4 Popups and surfaces

Popups distinguish direct site states from each ship’s states and link to their existing detail pages. Signed-in users can view and manage their own states here. Never present the aggregate as the site’s own record.

| Surface | Experience |
| --- | --- |
| Homepage | Discovery first, personal markers and popup actions for members. Omit the full personal toolbar and large statistics panel. |
| Explore Map | All five modes, personal state management and a compact, collapsible statistics panel in personal mode that keeps the map usable. |

**Example** panel metrics include unique ships, unique museums and countries explored.

### 5.5 Public sharing

`/u/{username}/map` is optional, private by default and read-only for other visitors. Check map access, then exclude disallowed underlying records **before** aggregation. Only permitted data may affect shape, color, filter membership, cluster counts, map statistics, tooltips, popups or serialized data. Respect statistics visibility as well. Private records cannot be inferred from changes to public markers or counts.

## 6. Engineering constraints

Keep the existing stack where practical. Favor incremental, backward-compatible changes, server authorization, privacy, maintainability and low operating cost. Measure query counts, response times and transfer sizes. Avoid unnecessary dependencies, paid infrastructure and external caches.

Preserve shared public catalog, map, Shuffle candidate and search caching, public Community caching and invalidation, request-scoped detail memoization, responsive thumbnail sizing, homepage Community streaming, map clustering and navigation restoration. Keep personal data outside shared caches. Prefer bounded personal queries joined to cached public data. Never query once per marker or ship.

## 7. Open decisions

Confirm completion timing. Decide avatar delivery limits and cleanup expectations. Before V2.2 clarify history sharing, country attribution and sorting of undated visits. Before V2.3 clarify map statistic scope under active filters. See the [plan](V2_1_IMPLEMENTATION_PLAN.md) for proposals.
