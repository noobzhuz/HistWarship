# Warship Explorer V2 — Product requirements

[中文](PRD_V2_CN.md) · [V2.1 engineering plan](V2_1_IMPLEMENTATION_PLAN.md) · [V2.2 implementation plan](V2_2_IMPLEMENTATION_PLAN.md)

## 1. Scope and authority

V1 helps visitors discover preserved warships and museums worldwide. V2 lets them build personal collections, keep a history of visits, personalize the map and participate in Community under a consistent public identity.

Sections 1–6 specify approved scope unless marked **Proposed**, **Preferred** or **Example**. Section 7 lists open decisions. The English and Chinese documents use the same section numbers. These decisions supersede conflicting future plans in [V1](PRD_EN.md). Preserve V1 history, [content standards](CONTENT_STANDARDS.md), catalog eligibility, existing records, associations and image credits. No catalog expansion in V2.

Keep discovery welcoming to casual visitors. Guests can browse, search both ships and museums, and read Community. Require sign-in for personal changes, posting, commenting, uploading and submitting edits as those capabilities ship. No ratings or popularity rankings.

## 2. Roadmap

Use the [roadmap](ROADMAP.md) for version scope and [feature ledger](PROJECT_STATUS.md) for delivery. Original V2 splits into V2.0 and V2.5 with P2 deferred to V3. V2.1, V2.2 and V2.3 in §§3–5 identify historical V2.0 work packages. Former V2.4 and V2.5 P1 work shares the V2.5 target.

| Version | Priority | Scope |
| --- | --- | --- |
| V1 | Foundation | Completed global ship and museum discovery, map, details, alias search, Shuffle, Community, authentication and production deployment |
| V2.0 | P0 | Released profiles, usernames, avatars, Bio, covers, public preview, ship and museum collections, Want to Visit and Visited, repeat visits, personalized maps and filters, privacy, account and Community integration |
| V2.0.1 | Increment | Automatic and manual OpenStreetMap and ArcGIS switching with persistent manual preferences |
| V2.0.2 | Early P1 subset | Administrator removal and restoration of posts, comments and replies with protected audit history |
| V2.0.3 | Increment | Email and password first, optional email OTP, mandatory registration verification, password recovery and management, existing Magic Link accounts preserved |
| V2.0.4-A | Fix | Browser translation compatibility, React text replacement resilience, Leaflet tooltip and focus lifecycle fixes |
| V2.0.4-B | Fix | Fewer tile requests, OSM HTTP failure detection, visible-area switching, cooldown, retry and map interaction improvements |
| V2.5 | P1 | Member photography, post images, likes, reply notifications, notification center, Community improvements and links from visits to Trip Reports |
| V2.5 | P1 | Contributions, corrections, supplementary information, museum information updates, moderation improvements beyond existing administrator tools and visual identity refinement |
| V3 | P2 | Localization, multilingual support, following and social relationships |

V2.0.x records product releases. Track production verification separately. Browser translation support is distinct from native localization. General image uploads are a candidate next step. V2.5 order and upload details await approval. SEO, indexing and public promotion remain unscheduled after V2. The [Community exploration layout](future-community-exploration.md) is speculative.

## 3. V2.1 — Profiles and accounts

### 3.1 Identity and completion

- **Username** uniquely identifies a public account, case-insensitively, at `/u/{username}`. **Display Name** is the primary visible author name, supports Unicode and need not be unique.
- Offer profile completion to new members and existing members without a username. Preserve sign-in, Auth identities, profiles, existing public names, contributions and ownership. Keep a safe author fallback for incomplete accounts. Never publish authentication email or derive a username from it.
- Implemented limits are 3–24 ASCII letters, digits or underscores for Username, 1–50 characters for Display Name and 300 for Bio.

### 3.2 Avatars

Generate initials on a deterministic soft background. Allow authenticated owners to upload, replace and remove their own image and restore the generated default. Account for storage, transfer and cleanup of superseded or removed files.

The browser accepts JPEG, PNG or WebP originals up to 5 MiB and crops locally. The server validates a 512×512 PNG and re-encodes a metadata-free WebP up to 512 KiB for Supabase Storage. General uploads wait for V2.5.

### 3.3 Profile and navigation

Show avatar, Display Name, @Username, Bio and optional join date subject to §3.4. Owners have Edit Profile, Settings and View as public. Link Community authors to their profiles as usernames become available.

| Surface | Progressive destinations |
| --- | --- |
| Profile | Overview, My Collection, My Map, Posts, Comments |
| Avatar dropdown | My Profile, My Map, Notifications, Settings, Log out |
| Settings | Edit Profile, Privacy, Account |

V2.1-B.2 retires My Activity. Profile opens the owner profile or username setup. Owners retain Posts, Comments, private Responses and Settings. The dropdown now offers My profile, Settings and Log out. My Map opens from the profile. The table includes future destinations. Keep desktop and mobile navigation accessible. Expose only functional destinations with real data. Never invent counts.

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

Below each ship and museum hero, provide three independent actions for Favorite / Favorited, Want to Visit and Mark as Visited / Visited. Give guests a compact sign-in flow and preserve the destination where supported. Defer visit photography and linked Community Trip Reports to V2.5.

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

Use the palette from af34897, replacing the original #00BFFF and #10B981 while preserving shape and color meanings.

Shape encodes Favorite. Color encodes visit intent and history. Gold is `#FFBF00`, Blue is `#66D4FF`, Green is `#047857`. All personalized markers have Dark Navy `#0F172A` outlines. The table uses 1 for true and 0 for false.

| State | Favorite | Want to Visit | Visited | Appearance |
| --- | --- | --- | --- | --- |
| 1 | 0 | 0 | 0 | Existing V1 marker unchanged |
| 2 | 0 | 1 | 0 | Blue flag `#66D4FF` |
| 3 | 0 | 0 | 1 | Green flag `#047857` |
| 4 | 0 | 1 | 1 | Flag, left `#66D4FF`, right `#047857` |
| 5 | 1 | 0 | 0 | Gold star `#FFBF00` |
| 6 | 1 | 1 | 0 | Blue star `#66D4FF` |
| 7 | 1 | 0 | 1 | Green star `#047857` |
| 8 | 1 | 1 | 1 | Star, left `#66D4FF`, right `#047857` |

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

Former-site additions and event relocation need a correction policy. Current country counts use the recorded museum’s current country. Recently added uses surviving sources and is owner-only. See the [ledger](PROJECT_STATUS.md) for §4 filter, layout and totals gaps. Explore statistics need filter rules and scheduling. See [release notes](V2_RELEASE.md) for avatar cleanup and traffic monitoring.
