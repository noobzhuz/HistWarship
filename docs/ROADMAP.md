# Warship Explorer product roadmap

This is the owner's version and priority reference. Start in [Project status](PROJECT_STATUS.md) for implementation and evidence. The [English](PRD_V2_EN.md) and [Chinese](PRD_V2_CN.md) PRDs define behavior. Their V2.1, V2.2 and V2.3 section names are historical work packages within V2.0. The former V2.4 and V2.5 P1 plans share one V2.5 target. Package versions and branch names do not define releases.

| Version | Product decision |
| --- | --- |
| V1 · completed and deployed | Global museum and ship discovery, site map, detail pages, search including alternate names, Shuffle, authentication and Community. |
| V2.0 · released P0 | Profiles and usernames, avatars, biography, catalog covers, public views, account and author integration, collections for both ships and sites, repeat visits, personalized maps, filters and configurable privacy. |
| V2.0.1 | Automatic and manual OpenStreetMap / ArcGIS switching with persistent manual choice. |
| V2.0.2 | Early P1 delivery of administrator removal and restoration of posts, comments and replies with protected history. |
| V2.0.3 | Password-first email sign-in, optional email OTP, mandatory registration verification, password recovery and management, continuity for Magic Link accounts. |
| V2.0.4-A | Browser translation resilience for React updates and Leaflet tooltip and focus cleanup. |
| V2.0.4-B | Fewer tile requests, OSM HTTP validation, visible-area fallback, cooldown, retry and smoother map interaction. |
| V2.5 · planned P1 | Feature expansion below. |
| V3 · deferred P2 | Native localization, multilingual support, following and social relationships. Browser translation support remains necessary. |

V2.0.x entries are released in the owner's product history. Deployment and production checks have separate evidence requirements.

## V2.5 scope

- General user photography, including post images. Profile avatars already have a dedicated upload path. Covers select credited catalog images.
- Community improvements, likes, reply notifications, notification center and links between visits and Trip Reports. Preserve the existing unified feed and private Responses. Further moderation improvements need definition beyond V2.0.2.
- Member contributions, supplementary information, corrections and museum information updates.
- Website visual identity refinement.

Image uploads are a candidate for discussion first. The owner has yet to approve sequencing, detailed upload requirements or a technical design. Clarify where photos may appear, access, limits, removal, moderation and storage costs before implementation. No schema or infrastructure choice follows from this list.

## Outside the scheduled work

SEO, indexing and public promotion remain deferred until after V2 without a release date. The [Community exploration layout](future-community-exploration.md) remains speculative. Earlier ideas such as AI translation, localized tiles, reputation and advanced recommendations have no independent approval here. Retain the no-ratings rule. Record further explicit P2 deferrals here when decided.
