# Warship Explorer V2 — Product requirements

[中文](PRD_V2_CN.md) · [V2.1 engineering plan](V2_1_IMPLEMENTATION_PLAN.md) · [V2.2 implementation plan](V2_2_IMPLEMENTATION_PLAN.md)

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
| Profile | Overview, My Collection, My Map, Posts, Comments |
| Avatar dropdown | My Profile, My Map, Notifications, Settings, Log out |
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
| Only me | Favorites, Want to Visit, Visited, visit dates, visit history | Five independent V2.2 controls, private for existing and new accounts |
| Only me | Personal map and additional exploration metrics | Additional sharing subject to §5.5 and §7 |
| Always private | Personal visit notes, authentication email, secrets, private account data | Never publishable |

- Sharing Visited permits visited entities. Showing any visit date requires both Visited and visit dates to be public. Notes are always owner-only. Additional sharing permissions can only narrow access to the underlying data (§4.5, §5.5).
- Hiding either profile listing leaves published contributions visible in Community. Public listings must respect Community visibility.
- Enforce permissions server-side in database queries, Server Components, APIs and Server Actions. Omit private data from serialized responses, metadata, map payloads and shared caches. Client-side hiding is insufficient. View as public must match anonymous access.

## 4. V2.2 — Collections and visits

### 4.1 Independent states and museum associations

Every Ship and MuseumSite supports Favorite, Want to Visit and Visited in all eight combinations. A visitor can love a ship and plan a return trip. The first two are explicit intentions. Visited follows from at least one recorded visit. Changing any one state preserves the other two.

- All three states carry from a ship to its museum. Marking a museum never implicitly marks its ships.
- For each intention, a museum qualifies by direct selection, by one or more associated ships, or both. Preserve the distinction. Removing a ship selection removes only its contribution. The museum stays marked until the last contribution and any direct selection are gone.
- Clearing a museum intention can also clear that same intention on all contributing ships **only after explicit confirmation** showing the impact. Cancelling leaves everything intact. Never use this cascade for Visited.

### 4.2 Visit events and history

One event covers one museum, zero or more of its ships, an optional calendar date and optional private notes of up to 2,000 Unicode code points. Chronological views place undated visits last. Logging a ship includes its museum automatically. Starting at a museum leaves all ships unchecked. Keep the chosen day unchanged across time zones. Allow repeat visits, including multiple events on one day.

- For a known date, find the same user's events at that museum on that day. Offer **Merge** by default and **Record separately** as an alternative. Show multiple matches separately and let the owner choose one. Never combine them all implicitly. Undated visits never merge automatically.
- Merging includes each ship once. Preserve existing notes, show how new text will be incorporated and require an explicit choice before discarding text.
- Owners can add visits, edit or delete one event, or remove individual ships. Removing the last ship leaves a museum-only visit. Deleting an event removes its memberships. Preserve every other event. Visited clears for each entity only when its own last visit disappears.
- When a ship moves, its Favorites and Want to Visit contributions follow the current museum. Existing visits still count for the ship and the original museum. Moving never marks the new museum Visited.

### 4.3 Detail pages and My Collection

Below each ship and museum hero, provide three independent actions for Favorite / Favorited, Want to Visit and Mark as Visited / Visited. Give guests a compact sign-in flow and preserve the destination where supported. Defer visit photography and linked Community Trip Reports beyond V2.2.

Use one **My Collection** profile entry. Within it offer Favorites / Want to Visit / Visited, each with All / Ships / Museums. Support search, country filters, ship-type filters where relevant, list/grid layouts and applicable sorting by recently added, name, country or visit date. Visited supports a **Collection** of distinct entities and a **Timeline** of events. Owners can open full histories, including repeat visits.

### 4.4 Overview and counts

Show statistics and recent visits on Overview. Count unique ships visited, unique museums visited and total events separately. Count visits per ship and per museum. Retain total ship visits, total museum visits and countries explored. Recalculate after changes. A single visit with two ships adds one event, one museum visit and one visit to each ship. A repeat increases frequency without duplicating entities.

### 4.5 Visibility across surfaces

Apply §3.4 before selecting, aggregating, ordering or paginating data. Hidden information must never influence statistics, activity or recent lists, timestamps, sorting, cursors, API or serialized responses, or shared caches. Public preview follows the same rules as anonymous access. Owners retain full access outside preview. Apply the following gates to all other viewers.

| Visible information | Required public settings |
| --- | --- |
| Favorites or Want to Visit, including their counts | The corresponding intention |
| Visited entities and unique ship and museum counts | Visited |
| Latest known visit date per entity | Visited and visit dates |
| Detailed history, total events and repeat counts | Visited and visit history |
| Dates in detailed history | Visited, visit history and visit dates |

When dates are private, present history in neutral museum and ship order. Omit recent activity, chronological sorting, substitute timestamps and any indication of whether a date was supplied. Personal notes always remain owner-only.

## 5. V2.3 — Personalized map

### 5.1 Map and filters

V2.3-A covers markers and data integration on Explore Map and the homepage. Both show all museums and personalize the signed-in viewer’s markers. Guests keep the public discovery map. Share the Leaflet implementation and preserve coordinates, associations, selection, deep links, Back/Forward restoration and responsive behavior.

On Explore Map, members select one mode at a time using the visible effective museum states from §4. Each mode counts distinct museums. The homepage has no additional filters. My Map uses the four personal filters and defaults to Marked.

| Mode | Matching MuseumSites |
| --- | --- |
| All | Every site |
| Marked | Any of the three states |
| Favorites | Site or any ship is a favorite |
| Want to Visit | Site or any ship is marked Want to Visit |
| Visited | A visit event names the site, including a visit logged through a ship |

### 5.2 Aggregation

Apply privacy before aggregation. Combine direct and current ship intentions independently for each museum. Visits remain at the museum recorded in each event after a ship moves. Aggregation never writes records.

Represent each matching MuseumSite exactly once. Personal markers never cluster, including at global zoom. Count only ordinary museums in the existing click-to-zoom clusters. Draw personal icons above ordinary markers and clusters, with selection on top. Resolve label collisions in selection, personal, then ordinary order. Labels may hide. Never hide or displace personal icons to resolve overlap.

**Example** — USS Massachusetts is a favorite and was visited at Battleship Cove. USS Lionfish is marked Want to Visit. Battleship Cove has all three effective states and matches all five modes, even without either direct museum selection.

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

Use original SVG five-point stars and flags with poles. Split states 4 and 8 vertically into equal halves with a sharp boundary. Avoid gradients and stacked badges. Keep anchors accurate, visual weight consistent and touch targets accessible. Name the museum and all active states in each accessible label. Explore Map includes a compact legend. Guests see only public symbols.

### 5.4 Popups and surfaces

V2.3-C uses the same selected museum on Explore Map and the homepage. Show an anchored desktop popup or a scrollable mobile bottom sheet with the museum name, location, collection controls, visit count and ship list. Each ship links to its detail page and has independent star, flag and checkmark controls. Guests can read details and sign in to return to the selected site.

Reuse §4 for direct and ship-derived intentions, confirmed removal, visit merging, history and editing. Fetch the museum and ship states together in an owner-only snapshot. Load visit history on demand. After saving, update the marker and unique site counts without refitting. Keep eligible selections open. If the filter excludes the museum, clear the selection and URL site parameter while keeping the viewport.

| Surface | Experience |
| --- | --- |
| Homepage | All museums, personalized for members, without filters or a large statistics panel. |
| Explore Map | All museums by default. Members have five filters. A collapsible statistics panel is planned for personal mode. |
| My Map | Place directly below My Collection. Keep the banner and sidebar around a responsive map about 500 px tall on desktop. Use My Map for the owner and Map for visitors. |

**Example** panel metrics include unique ships, unique museums and countries explored.

### 5.5 Public sharing

Under Collections & Visits, **Personal map** defaults to **Only me**. Public enables the Map tab and direct links for visitors. Both sizes use the same server permission check. View as public follows guest permissions throughout. Hiding the map leaves the owner's collection and Explore Map intact.

Exclude private Favorites, Want to visit and Visited records **before** combining states, counting museums, filtering, fitting bounds or preparing popup and serialized data. A public favorite with a private visit stays a yellow star. A public visit with a private favorite stays a green flag. Omit sites with no visible states. Map markers disclose no dates, visit history or notes. Other views keep their date and history rules. Notes always remain private.

Initially fit visible markers unless restoring a viewport. Reset fits the current filter. Keep Marked, Favorites, Want to visit and Visited local. Preserve the filter, viewport, selected museum and preview mode through View full map and Back to profile. Identify the map owner. Reuse the legend, unclustered markers, desktop popups and mobile sheets. Owners edit their own museum and ship states. Visitors see the owner's public states separately from their own controls. Visitor edits never affect the displayed profile's markers, counts or bounds. Guests can sign in and return.

**V2.3-D status · 2026-12-25** — Implemented locally. TypeScript, optimized build and 80 offline checks passed, including all 64 sharing combinations. ESLint reported three existing warnings. The development migration is applied. All 64 stored privacy combinations and both live collection tests passed. Chrome verified the four viewer modes and saving and revoking sharing with disposable development accounts. See [progress](V2_PROGRESS.md).

## 6. Engineering constraints

Keep the existing stack where practical. Favor incremental, backward-compatible changes, server authorization, privacy, maintainability and low operating cost. Measure query counts, response times and transfer sizes. Avoid unnecessary dependencies, paid infrastructure and external caches.

Preserve shared public catalog, map, Shuffle candidate and search caching, public Community caching and invalidation, request-scoped detail memoization, responsive thumbnail sizing, homepage Community streaming, map clustering and navigation restoration. Keep personal data outside shared caches. Prefer bounded personal queries joined to cached public data. Never query once per marker or ship.

## 7. Open decisions

V2.1 avatar delivery limits and cleanup remain launch review items. For V2.2 review former-site corrections, country attribution and recently added ordering. See the [V2.2 implementation plan](V2_2_IMPLEMENTATION_PLAN.md). Before adding a statistics panel, clarify which metrics follow the active map filter.
