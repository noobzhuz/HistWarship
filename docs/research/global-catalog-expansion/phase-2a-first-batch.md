# Phase 2A first insertion-batch recommendation

Status: Infrastructure recommendation only; no catalog records are approved for insertion by this document
Reviewed: 2026-11-23

## Recommended scope

Research and approve an 11-Ship batch across five MuseumSites:

| MuseumSite | Site disposition | Ships | Why this group is first |
| --- | --- | --- | --- |
| Portsmouth Historic Dockyard | Reuse existing site | HMS Warrior, HMS M.33, Mary Rose | Three eligible vessels can reuse a verified published POI and strong National Museum of the Royal Navy / Mary Rose sources. |
| The Historic Dockyard Chatham | Insert one shared site | HMS Cavalier, HMS Ocelot, HMS Gannet | One operator covers three distinct vessel types at a shared destination; HMS Gannet also tests the approved restored-original sailing-warship policy. |
| Charlestown Navy Yard | Insert one shared site | USS Constitution, USS Cassin Young | U.S. Navy and National Park Service sources support two ships at one destination; Constitution tests historic sailing-warship mapping. |
| JMSDF Kure Museum | Insert one site | JS Akishio | Adds Asian discovery with a public institutional source and a straightforward submarine relationship. |
| Australian National Maritime Museum | Insert one shared site | HMAS Vampire, HMAS Onslow | Adds Oceania and tests one verified site shared by a destroyer and submarine. |

This group is deliberately smaller than Wave A. It provides geographic diversity, four shared-site cases, one existing-site reuse case, multiple vessel types, and authoritative operators without treating easy record count as the objective.

## Evidence still required before insertion approval

No record in this recommendation is implementation-ready solely because it appears in the Phase 1 inventory. The next research package must supply:

- original Basic summaries and dated `sourceNotes` for all 11 Ships and four new MuseumSites;
- exact official visitor identity for each site and each Ship association;
- official-entrance or site-footprint coordinate QA for Charlestown, Chatham, Kure, and Sydney;
- an explicit status decision for every entity, using `UNKNOWN` where vessel-specific public access is not established;
- duplicate review for HMS Gannet, HMS Warrior, Mary Rose, and USS Constitution names and stable canonical slugs;
- precise `typeLabel` values and enum mappings, including HMS M.33 as `OTHER` with a monitor label and the sailing vessels as `SAILING_WARSHIP`;
- review of current route/access language so site operation is not converted into a promise that a particular ship interior is open;
- approved deterministic IDs and an explicit production-batch allowlist.

The Phase 1 evidence specifically leaves vessel-specific access or opening detail unresolved for HMS Ocelot, USS Cassin Young, and JS Akishio. These are not automatic blockers: a researched `UNKNOWN` is valid, but the uncertainty must be deliberate and source-noted. Coordinates for every proposed new site remain preliminary until the dedicated QA above is complete.

## Not included in the first batch

- U.S. Brig Niagara is excluded and must not receive a Ship record or cause creation of an Erie Maritime Museum site.
- The remaining Wave A, Wave B, deferred, and discovery-backlog records stay in research. The 49-Ship/37-site checkpoint is not a ceiling.
- No image research is bundled into Basic insertion; approved placeholders remain the technical fallback.
