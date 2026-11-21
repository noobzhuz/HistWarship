export type SeedMuseumSite = {
  id: string;
  slug: string;
  name: string;
  city: string;
  country: string;
  coordinates: [number, number];
  summary: string;
  image: string;
  shipSlugs: string[];
  description?: string;
  address?: string;
  visitorInfo?: string;
  accessibilityNotes?: string;
  visitDurationMinutes?: number | null;
  officialWebsite?: string;
  wikipediaUrl?: string;
  sourceNotes?: string;
  openStatus?: "OPEN" | "TEMPORARILY_CLOSED" | "EXTERIOR_ONLY" | "MEMORIAL_ONLY" | "CLOSED" | "UNKNOWN";
  statusNote?: string;
  statusUpdatedAt?: Date;
  statusSourceUrl?: string;
  expectedReopenText?: string;
  expectedReopenDate?: Date;
};

export type SeedShip = {
  id: string;
  slug: string;
  name: string;
  className: string;
  type: string;
  launched: number;
  country: string;
  siteSlug: string;
  summary: string;
  image: string;
  hullNumber?: string;
  commissionedYear?: number;
  decommissionedYear?: number | null;
  preservationStatus?: "PRESERVED" | "PARTIALLY_PRESERVED" | "RESTORATION" | "DISPLAY_ONLY" | "UNKNOWN";
  openStatus?: "OPEN" | "TEMPORARILY_CLOSED" | "EXTERIOR_ONLY" | "MEMORIAL_ONLY" | "CLOSED" | "UNKNOWN";
  statusNote?: string;
  statusUpdatedAt?: Date;
  statusSourceUrl?: string;
  expectedReopenText?: string;
  expectedReopenDate?: Date;
  overview?: string;
  whyVisit?: string;
  history?: string;
  technicalInfo?: Record<string, string | number | boolean>;
  visitorNotes?: string;
  officialWebsite?: string;
  wikipediaUrl?: string;
  sourceNotes?: string;
};

// Noon UTC keeps this date on November 19 in UTC and U.S. display time zones.
const US_CONTENT_REVIEWED_AT = new Date("2026-11-19T12:00:00.000Z");

// Noon UTC keeps this date on November 20 in UTC and U.S. display time zones.
const UK_CONTENT_REVIEWED_AT = new Date("2026-11-20T12:00:00.000Z");

export const sites: SeedMuseumSite[] = [
  {
    id: "site-salem",
    slug: "united-states-naval-shipbuilding-museum",
    name: "United States Naval Shipbuilding Museum",
    city: "Quincy, Massachusetts",
    country: "United States",
    coordinates: [42.2442, -70.9692],
    summary: "A Quincy museum aboard USS Salem that connects the preserved heavy cruiser with the history of the Fore River Shipyard where she was built.",
    image: "/placeholder-site.svg",
    shipSlugs: ["uss-salem"],
    description: "The United States Naval Shipbuilding Museum interprets naval construction and service from a surviving postwar heavy cruiser in the former Fore River Shipyard. USS Salem is the central experience, supported by exhibits on the yard, military history, weapons, and ship models. The setting gives visitors two connected stories: how a large warship operated and how Quincy's shipbuilding workforce produced vessels for the U.S. Navy.",
    address: "549 South Street, Pier 3, Quincy, MA 02169, United States",
    visitorInfo: "The museum operates seasonally and currently offers self-guided visits; guided tours and group arrangements depend on advance booking and guide availability. Check the official visitor page for current dates, admission, tour arrangements, and transit details before traveling.",
    accessibilityNotes: "Current official guidance describing physical accessibility aboard USS Salem was not located during this review. Visitors with mobility or access requirements should contact the museum before traveling; missing published guidance is not evidence that the museum is inaccessible.",
    officialWebsite: "https://www.uss-salem.org/visit/",
    sourceNotes: "Museum identity, visitor guidance, and exhibits were checked against the United States Naval Shipbuilding Museum's official site on 2026-11-19. USS Salem history was cross-checked with the Naval History and Heritage Command. Editorial summary by Warship Explorer; verify current access with the museum before traveling.",
    openStatus: "OPEN",
    statusNote: "The museum operates seasonally. Confirm current dates, tour availability, and ship access on the official visitor page before traveling.",
    statusUpdatedAt: US_CONTENT_REVIEWED_AT,
    statusSourceUrl: "https://www.uss-salem.org/visit/",
  },
  {
    id: "site-battleship-cove",
    slug: "battleship-cove",
    name: "Battleship Cove",
    city: "Fall River, Massachusetts",
    country: "United States",
    coordinates: [41.7066, -71.1633],
    summary: "A Fall River waterfront museum where visitors can compare a preserved battleship, destroyer, submarine, and smaller naval craft in one collection.",
    image: "/placeholder-site.svg",
    shipSlugs: ["uss-massachusetts", "uss-lionfish", "uss-joseph-p-kennedy-jr"],
    description: "Battleship Cove presents several kinds of twentieth-century naval vessel side by side. USS Massachusetts anchors the collection, joined by USS Joseph P. Kennedy Jr., USS Lionfish, PT boats, and other craft. The varied fleet makes the site especially useful for understanding differences in vessel scale, crew environment, and mission rather than viewing one ship in isolation.",
    address: "5 Water Street, Fall River, MA 02721, United States",
    visitorInfo: "Exploring the historic ships can involve outdoor waterfront conditions, steep ladders, narrow passageways, small doors, and deck obstructions. Current routes, operating dates, and vessel access may change, so review the official hours, tour maps, and safety guidance before traveling. Parking information is available on the official directions page.",
    accessibilityNotes: "The museum publishes accessible-parking information, while its ship-safety guidance notes steep ladders, narrow passageways, small doors, and other physical obstacles. This is not a complete vessel-by-vessel accessibility assessment; visitors with mobility or other access requirements should contact Battleship Cove for current guidance before visiting.",
    visitDurationMinutes: null,
    officialWebsite: "https://www.battleshipcove.org/",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Battleship_Cove",
    sourceNotes: "Collection, visitor, safety, and address information were checked against Battleship Cove's official site on 2026-11-19. National Historic Landmark listings were checked against the National Park Service. Editorial summary by Warship Explorer; verify current access with the museum before traveling.",
    openStatus: "OPEN",
    statusNote: "Operating dates and vessel routes can vary. Check Battleship Cove's official hours, tour maps, and safety guidance before traveling.",
    statusUpdatedAt: US_CONTENT_REVIEWED_AT,
    statusSourceUrl: "https://www.battleshipcove.org/hours-and-admission",
  },
  {
    id: "site-belfast",
    slug: "hms-belfast-site",
    name: "HMS Belfast",
    city: "London",
    country: "United Kingdom",
    coordinates: [51.5066, -0.0816],
    summary: "Imperial War Museums' preserved Town-class cruiser on the River Thames, offering a shipboard museum experience in central London.",
    image: "/placeholder-site.svg",
    shipSlugs: ["hms-belfast"],
    description: "HMS Belfast is both the museum site and its principal historic object: a preserved Royal Navy light cruiser moored on the Thames. The ship's interpretation connects twentieth-century naval operations with the work, living conditions, and organization of the people aboard. The central London setting makes Belfast easy to combine with other heritage visits, but the experience remains a route through a historic warship rather than a conventional level-floor museum.",
    address: "The Queen's Walk, London SE1 2JH, United Kingdom",
    visitorInfo: "Book or check current admission through Imperial War Museums before traveling. The route can include ladders, low or restricted clearances, and overhead and floor-level hazards. Tour formats and available areas vary, so use the official booking and access pages for date-specific information.",
    accessibilityNotes: "Access varies by route and date. Imperial War Museums currently describes both routes requiring vertical ladders and a one-level guided option designed for visitors with restricted mobility, while warning that step-free access may be unavailable on some dates. This does not establish that the whole ship is either accessible or inaccessible. Visitors with access requirements should review the selected date and contact the museum when needed.",
    visitDurationMinutes: null,
    officialWebsite: "https://www.iwm.org.uk/visits/hms-belfast",
    sourceNotes: "Museum identity, address, visitor route, and access guidance were checked against Imperial War Museums sources. Current admission was verified through IWM's official ticket portal on 2026-11-20. Editorial summary by Warship Explorer; confirm date-specific access before traveling.",
    openStatus: "OPEN",
    statusNote: "Admission is available, but visitor routes and step-free access can vary by date. Check IWM's booking calendar and access guidance before traveling.",
    statusUpdatedAt: UK_CONTENT_REVIEWED_AT,
    statusSourceUrl: "https://tickets.iwm.org.uk/category/58812?branches_branchID=2996",
  },
  {
    id: "site-victory",
    slug: "portsmouth-historic-dockyard",
    name: "Portsmouth Historic Dockyard",
    city: "Portsmouth",
    country: "United Kingdom",
    coordinates: [50.8019, -1.1094],
    summary: "A multi-attraction naval heritage destination in Portsmouth, bringing HMS Victory together with historic ships, museums, galleries, and live conservation.",
    image: "/placeholder-site.svg",
    shipSlugs: ["hms-victory"],
    description: "Portsmouth Historic Dockyard presents several centuries of British naval history across preserved ships, purpose-built museums, historic buildings, galleries, and working conservation areas. HMS Victory is the catalog's associated ship, but it forms one part of a much larger destination that also includes other vessels and museum attractions. The site lets visitors compare different periods and kinds of naval experience in one location. Because attraction access and ticket coverage vary, planning should begin with the official attraction, ticket, and opening pages.",
    address: "Victory Gate, HM Naval Base, Portsmouth PO1 3LJ, United Kingdom",
    visitorInfo: "Enter through Victory Gate and check current opening information for each intended attraction. Ticket products cover different numbers of ships or museums, so do not assume that every admission option includes the full site. Some experiences are in Gosport and may involve separate transport arrangements. Review the official travel page for rail, parking, and access details before traveling.",
    accessibilityNotes: "Accessibility varies substantially by attraction. The official guide lists level-access galleries and facilities as well as historic ships with stairs, low ceilings, uneven floors, and other constraints. HMS Victory has a limited wheelchair route subject to availability, and conservation can make that route unavailable on certain dates. Visitors with access requirements should consult the attraction-specific guidance and contact the Dockyard before visiting when necessary.",
    visitDurationMinutes: null,
    officialWebsite: "https://historicdockyard.co.uk/",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Portsmouth_Historic_Dockyard",
    sourceNotes: "Site identity, address, attractions, tickets, travel, and accessibility were checked against Portsmouth Historic Dockyard's official pages on 2026-11-20. HMS Victory's preservation context was cross-checked with Royal Navy Museums. Editorial summary by Warship Explorer; verify current attraction access and ticket coverage before traveling.",
    openStatus: "OPEN",
    statusNote: "The Dockyard is operating, but attraction hours, ticket coverage, transport links, and conservation-related access can vary. Check the official opening and ticket pages before traveling.",
    statusUpdatedAt: UK_CONTENT_REVIEWED_AT,
    statusSourceUrl: "https://historicdockyard.co.uk/plan-your-visit/opening-times/",
  },
  {
    id: "site-mikasa",
    slug: "mikasa-park",
    name: "Mikasa Park",
    city: "Yokosuka",
    country: "Japan",
    coordinates: [35.2851, 139.6744],
    summary: "A waterfront park built around the preserved pre-dreadnought battleship Mikasa.",
    image: "/placeholder-site.svg",
    shipSlugs: ["mikasa"],
  },
  {
    id: "site-aurora",
    slug: "aurora-museum-ship",
    name: "Aurora Museum Ship",
    city: "Saint Petersburg",
    country: "Russia",
    coordinates: [59.9555, 30.3378],
    summary: "The preserved Russian cruiser Aurora on the Petrogradskaya Embankment.",
    image: "/placeholder-site.svg",
    shipSlugs: ["aurora"],
  },
  {
    id: "site-maritiman",
    slug: "maritiman",
    name: "Maritiman",
    city: "Gothenburg",
    country: "Sweden",
    coordinates: [57.7101, 11.9665],
    summary: "A floating maritime museum whose collection includes the destroyer HSwMS Småland.",
    image: "/placeholder-site.svg",
    shipSlugs: ["hswms-smaland"],
  },
];

export const ships: SeedShip[] = [
  {
    id: "ship-salem",
    slug: "uss-salem",
    name: "USS Salem",
    className: "Des Moines class",
    type: "Heavy cruiser",
    launched: 1947,
    country: "United States",
    siteSlug: "united-states-naval-shipbuilding-museum",
    summary: "The sole surviving Des Moines-class heavy cruiser, preserved at the Quincy shipyard where she was built after service as a U.S. fleet flagship.",
    image: "/placeholder-ship.svg",
    hullNumber: "CA-139",
    commissionedYear: 1949,
    decommissionedYear: 1959,
    preservationStatus: "PRESERVED",
    openStatus: "OPEN",
    statusNote: "The museum operates seasonally, and tour arrangements or interpreted areas may change. Check the official visitor page before traveling.",
    statusUpdatedAt: US_CONTENT_REVIEWED_AT,
    statusSourceUrl: "https://www.uss-salem.org/visit/",
    overview: "USS Salem is a post-Second World War heavy cruiser built at Quincy's Fore River yard. Her large hull, rapid-firing 8-inch main battery, and command facilities reflect the final development of the U.S. Navy's gun-armed heavy cruiser. Today the ship anchors the United States Naval Shipbuilding Museum, connecting Salem's naval career with the history of the industrial yard that constructed her.",
    whyVisit: "Seeing Salem in person makes the scale and complexity of the last U.S. heavy-cruiser design easier to grasp. When included in the museum's current interpretation and available route, command, weapons, machinery, and crew areas connect the ship's systems to daily life aboard. Her location in the shipyard where she was built also gives the visit an unusually direct connection to naval construction.",
    history: "Launched in 1947 and commissioned in 1949, USS Salem served principally with the Atlantic and Mediterranean fleets, including repeated duty as Sixth Fleet flagship. Her service included relief assistance after the 1953 Ionian Islands earthquake. She was decommissioned in 1959, removed from the naval register in 1991, and transferred to Quincy for preservation in 1994.",
    technicalInfo: {
      length: "717 ft",
      maximumSpeed: "33 knots",
      mainBattery: "Nine 8-inch/55 guns in three triple turrets",
      complement: "1,738 (official as-built reference)",
    },
    visitorNotes: "The museum currently offers self-guided visits, with guided tours available by advance arrangement and guide availability. Interpreted areas and the available route can change, so confirm current schedules, access, and group arrangements on the official visitor page before traveling.",
    officialWebsite: "https://www.uss-salem.org/exhibits/uss-salem/",
    wikipediaUrl: "https://en.wikipedia.org/wiki/USS_Salem_(CA-139)",
    sourceNotes: "Service history and specifications are based on the Naval History and Heritage Command. Visitor information was checked against the United States Naval Shipbuilding Museum on 2026-11-19. Editorial summary by Warship Explorer; verify current access with the museum before traveling.",
  },
  {
    id: "ship-massachusetts",
    slug: "uss-massachusetts",
    name: "USS Massachusetts",
    className: "South Dakota class",
    type: "Battleship",
    launched: 1941,
    country: "United States",
    siteSlug: "battleship-cove",
    summary: "A South Dakota-class battleship preserved at Battleship Cove after combat service in both the Atlantic and Pacific during the Second World War.",
    image: "/placeholder-ship.svg",
    hullNumber: "BB-59",
    commissionedYear: 1942,
    decommissionedYear: 1947,
    preservationStatus: "PRESERVED",
    openStatus: "OPEN",
    statusNote: "Operating dates and the visitor route can change. Check Battleship Cove's current hours, tour map, and safety guidance before traveling.",
    statusUpdatedAt: US_CONTENT_REVIEWED_AT,
    statusSourceUrl: "https://www.battleshipcove.org/hours-and-admission",
    overview: "USS Massachusetts combines the scale of a fast battleship with a service history spanning the North African landings and major Pacific operations. Her nine 16-inch guns, armored hull, and large crew make the demands of operating a capital ship tangible. Preserved in Fall River since 1965, she is the central vessel in a museum collection that also includes a destroyer and a submarine.",
    whyVisit: "The visit conveys the size and density of a Second World War battleship in a way plans and photographs cannot. Seeing Massachusetts beside smaller vessels at Battleship Cove also makes the different roles, living conditions, and proportions of a battleship, destroyer, and submarine easier to compare.",
    visitorNotes: "Battleship Cove currently includes Massachusetts on its self-guided ship route. Historic warships can involve steep ladders, narrow passageways, small doors, and deck obstructions; check the museum's current tour map, safety guidance, and operating information before traveling.",
    history: "Commissioned in 1942, USS Massachusetts first saw combat during Operation Torch off Casablanca. She then transferred to the Pacific, supporting carrier and amphibious operations through the end of the war and earning 11 battle stars. Decommissioned in 1947, she remained in reserve until being removed from the naval register in 1962 and transferred to Massachusetts for preservation in 1965.",
    technicalInfo: {
      standardDisplacement: "35,000 tons",
      length: "680 ft 10 in",
      maximumSpeed: "27 knots",
      mainBattery: "Nine 16-inch/45 guns in three triple turrets",
    },
    officialWebsite: "https://www.battleshipcove.org/uss-massachusetts-bb59",
    wikipediaUrl: "https://en.wikipedia.org/wiki/USS_Massachusetts_(BB-59)",
    sourceNotes: "Service history and specifications are based on the Naval History and Heritage Command. Visitor information was checked against Battleship Cove on 2026-11-19. Editorial summary by Warship Explorer; verify current access with the museum before traveling.",
  },
  {
    id: "ship-lionfish",
    slug: "uss-lionfish",
    name: "USS Lionfish",
    className: "Balao class",
    type: "Submarine",
    launched: 1943,
    country: "United States",
    siteSlug: "battleship-cove",
    summary: "A preserved Balao-class submarine at Battleship Cove, representing the U.S. fleet submarines that carried the Pacific undersea campaign late in the Second World War.",
    image: "/placeholder-ship.svg",
    hullNumber: "SS-298",
    commissionedYear: 1944,
    decommissionedYear: 1953,
    preservationStatus: "PRESERVED",
    openStatus: "OPEN",
    statusNote: "Lionfish is currently included on Battleship Cove's ship tour, but schedules and the visitor route can change. Check the official hours and tour map before traveling.",
    statusUpdatedAt: US_CONTENT_REVIEWED_AT,
    statusSourceUrl: "https://www.battleshipcove.org/hours-and-admission",
    overview: "USS Lionfish entered service late in 1944 and completed two Pacific war patrols before the end of the Second World War. She later returned briefly to active service and served as a reserve training submarine before preservation. Displayed beside much larger surface ships at Battleship Cove, Lionfish provides a compact counterpoint to the battleship and destroyer collection.",
    whyVisit: "Lionfish's narrow hull and tightly concentrated machinery, weapons, and crew functions make the physical constraints of a fleet submarine easier to understand. Her position beside Massachusetts and Joseph P. Kennedy Jr. also lets visitors compare three very different naval roles and scales in one museum setting.",
    history: "Launched in 1943 and commissioned in 1944, USS Lionfish carried out two Pacific war patrols in 1945. She was decommissioned in 1946, returned to service from 1951 to 1953, and then supported reserve training in Providence. Battleship Cove records that she was placed on permanent display in 1973.",
    technicalInfo: {
      length: "311 ft 9 in",
      surfaceSpeed: "20.25 knots",
      torpedoArmament: "Ten 21-inch tubes",
      complement: "66 (official as-built reference)",
    },
    visitorNotes: "Battleship Cove currently includes Lionfish on a combined self-guided route with USS Joseph P. Kennedy Jr. Conditions and access can change; consult the museum's current tour map, safety guidance, and operating information before traveling.",
    officialWebsite: "https://www.battleshipcove.org/uss-lionfish-ss298",
    wikipediaUrl: "https://en.wikipedia.org/wiki/USS_Lionfish",
    sourceNotes: "Service history and specifications are based on the Naval History and Heritage Command and Battleship Cove's official ship history. Visitor information was checked against Battleship Cove on 2026-11-19. Editorial summary by Warship Explorer; verify current access with the museum before traveling.",
  },
  {
    id: "ship-joseph-p-kennedy-jr",
    slug: "uss-joseph-p-kennedy-jr",
    name: "USS Joseph P. Kennedy Jr.",
    className: "Gearing class",
    type: "Destroyer",
    launched: 1945,
    country: "United States",
    siteSlug: "battleship-cove",
    summary: "A preserved Gearing-class destroyer whose service connected the Korean War, Cold War fleet modernization, the Cuban Missile Crisis, and U.S. spaceflight recovery operations.",
    image: "/placeholder-ship.svg",
    hullNumber: "DD-850",
    commissionedYear: 1945,
    decommissionedYear: 1973,
    preservationStatus: "PRESERVED",
    openStatus: "OPEN",
    statusNote: "The destroyer is currently included on Battleship Cove's ship tour, but schedules and the visitor route can change. Check the official hours and tour map before traveling.",
    statusUpdatedAt: US_CONTENT_REVIEWED_AT,
    statusSourceUrl: "https://www.battleshipcove.org/hours-and-admission",
    overview: "USS Joseph P. Kennedy Jr. entered service just after the Second World War and went on to a varied Cold War career. Her Korean War deployment, FRAM modernization, Cuban quarantine duty, and space-program support show how a destroyer designed in the 1940s adapted to new missions. Now preserved at Battleship Cove, she also houses the Admiral Arleigh Burke National Destroyer Museum.",
    whyVisit: "The ship offers a human-scale contrast to the much larger USS Massachusetts and shows how destroyers combined speed, weapons, sensors, and varied assignments in a compact hull. Her preserved setting also helps visitors see the physical consequences of adapting a late-war design for anti-submarine and Cold War service.",
    history: "Launched and commissioned in 1945, USS Joseph P. Kennedy Jr. later served in the Korean War, underwent a major FRAM I modernization, participated in the 1962 Cuban quarantine, and supported U.S. crewed-spaceflight recovery work. She was decommissioned in 1973 and acquired for preservation at Battleship Cove the following year.",
    technicalInfo: {
      configurationContext: "Selected specifications are as built; the ship was later modernized under FRAM I",
      lengthAsBuilt: "390 ft 6 in",
      maximumSpeedAsBuilt: "35 knots",
      mainBatteryAsBuilt: "Six 5-inch/38 guns",
      complementAsBuilt: "367",
    },
    visitorNotes: "Battleship Cove currently includes the destroyer on a combined self-guided route with USS Lionfish. Routes and access can change; consult the museum's current tour map, safety guidance, and operating information before traveling.",
    officialWebsite: "https://www.battleshipcove.org/uss-joseph-p-kennedy-jr-dd850",
    wikipediaUrl: "https://en.wikipedia.org/wiki/USS_Joseph_P._Kennedy_Jr.",
    sourceNotes: "Service history and specifications are based on the Naval History and Heritage Command, Battleship Cove, and National Park Service heritage material. Visitor information was checked against Battleship Cove on 2026-11-19. Editorial summary by Warship Explorer; verify current access with the museum before traveling.",
  },
  {
    id: "ship-belfast",
    slug: "hms-belfast",
    name: "HMS Belfast",
    className: "Town class",
    type: "Light cruiser",
    launched: 1938,
    country: "United Kingdom",
    siteSlug: "hms-belfast-site",
    summary: "A preserved Town-class light cruiser whose service links the Arctic convoys, the Battle of North Cape, D-Day, and the Korean War.",
    image: "/placeholder-ship.svg",
    hullNumber: "C35",
    commissionedYear: 1939,
    decommissionedYear: 1963,
    preservationStatus: "PRESERVED",
    openStatus: "OPEN",
    statusNote: "Visitor routes and step-free access can vary by date. Check IWM's current booking and access guidance before traveling.",
    statusUpdatedAt: UK_CONTENT_REVIEWED_AT,
    statusSourceUrl: "https://tickets.iwm.org.uk/category/58812?branches_branchID=2996",
    overview: "HMS Belfast is a Royal Navy Town-class light cruiser launched in 1938 and preserved on the River Thames. Her service spans some of the most demanding naval operations of the Second World War, followed by postwar deployment in East Asia and combat during the Korean War. Now part of Imperial War Museums, the ship connects large-scale naval events with the work and living conditions of the people who operated a complex twentieth-century warship.",
    whyVisit: "Seeing Belfast in person makes the cruiser's scale and tightly layered design tangible in a way that plans and photographs cannot. The current visitor experience interprets command, weapons, engineering, medical, and living functions across the ship, while the Thames setting places a major preserved warship within central London. Routes differ in physical difficulty and availability, so no particular deck or compartment should be assumed open without checking current guidance.",
    history: "Launched in Belfast in March 1938 and commissioned in August 1939, HMS Belfast was badly damaged by a magnetic mine only months into the Second World War. After extensive repair and reconstruction, she escorted Arctic convoys, helped engage Scharnhorst at the Battle of North Cape, and supported the Normandy landings with naval gunfire. She later served in East Asia and during the Korean War. Retired from Royal Navy service in 1963, she was saved from disposal, opened to the public in London in 1971, and became part of Imperial War Museums in 1978.",
    technicalInfo: {
      identifier: "Pennant number C35",
      lengthOverall: "About 613 ft / 187 m",
      displacementContext: "11,553 tons in the Imperial War Museums source",
      mainBattery: "Twelve 6-inch guns",
      complementContext: "About 950 in IWM visitor interpretation; crew size varied by period and role",
    },
    visitorNotes: "HMS Belfast is a historic warship with ladders, restricted clearances, and overhead and floor-level hazards. Current admission is available, but routes and step-free access can vary by date and by tour. Consult IWM's current access information and booking calendar before traveling, especially for mobility or other access requirements.",
    officialWebsite: "https://www.iwm.org.uk/visits/hms-belfast",
    wikipediaUrl: "https://en.wikipedia.org/wiki/HMS_Belfast",
    sourceNotes: "History and visitor interpretation were checked against Imperial War Museums, with dimensions cross-checked against National Historic Ships UK. Current admission and route guidance were reviewed on 2026-11-20. Editorial summary by Warship Explorer; confirm current access with IWM before traveling.",
  },
  {
    id: "ship-victory",
    slug: "hms-victory",
    name: "HMS Victory",
    className: "104-gun first-rate",
    type: "Ship of the line",
    launched: 1765,
    country: "United Kingdom",
    siteSlug: "portsmouth-historic-dockyard",
    summary: "Nelson's flagship at Trafalgar, preserved at Portsmouth as a still-commissioned Royal Navy first-rate undergoing major conservation.",
    image: "/placeholder-ship.svg",
    commissionedYear: 1778,
    decommissionedYear: null,
    preservationStatus: "RESTORATION",
    openStatus: "OPEN",
    statusNote: "HMS Victory remains open during major conservation, but scaffolding, temporary closures, restricted views, and accessible-route availability can change. Check the official attraction and accessibility pages before traveling.",
    statusUpdatedAt: UK_CONTENT_REVIEWED_AT,
    statusSourceUrl: "https://historicdockyard.co.uk/attractions/hms-victory/",
    overview: "HMS Victory is a wooden first-rate ship of the line completed in 1765. Her long career included service in the American War of Independence and the French Revolutionary and Napoleonic Wars, but she is best known as Vice-Admiral Lord Nelson's flagship at the Battle of Trafalgar in 1805. Victory remains a commissioned Royal Navy ship and is preserved in Portsmouth's No. 2 dry dock. The ship is now both a historic vessel and an active conservation site, revealing how a large Georgian warship was built, operated, repaired, and interpreted across more than two and a half centuries.",
    whyVisit: "Victory offers a direct encounter with the scale, crowded working environment, and layered construction of a Georgian first-rate. The current experience combines the ship's Trafalgar story with views of a major live conservation project, making preservation itself part of the visit. Scaffolding and temporary route changes mean that particular decks, cabins, or views should not be promised in advance.",
    history: "Completed at Chatham in 1765, HMS Victory spent her early years in reserve and was first commissioned in 1778 before serving in major late-eighteenth-century conflicts. In 1805 she led one of the British columns at Trafalgar as Nelson's flagship. Victory later took on harbor and ceremonial roles, entered No. 2 dry dock at Portsmouth in 1922, and opened officially to the public in 1928. She remains in commission and continues as the flagship of the First Sea Lord while Royal Navy Museums carries out a long-term structural conservation programme.",
    technicalInfo: {
      commissioningContext: "First commissioned in 1778; later commissioned for multiple active periods and remains commissioned",
      length: "227 ft",
      displacement: "About 3,500 tons",
      armamentAtTrafalgar: "104 guns",
      complementAtTrafalgar: "821",
      speed: "9 knots on the official visitor facts page",
    },
    visitorNotes: "HMS Victory remains open during major conservation, but scaffolding surrounds and extends aboard the ship, and some areas or views may be temporarily restricted. The historic route includes stairs, rope banisters, low and narrow openings, low light, and uneven floors. Check the official attraction and accessibility pages before traveling; current official guidance says wheelchair access and route availability can change during the work.",
    officialWebsite: "https://historicdockyard.co.uk/attractions/hms-victory/",
    wikipediaUrl: "https://en.wikipedia.org/wiki/HMS_Victory",
    sourceNotes: "History, first commissioning, continuing commission, and selected specifications were checked against Royal Navy Museums, Royal Navy, and Historic England sources. Current conservation, admission, and access guidance were reviewed on Portsmouth Historic Dockyard's official pages on 2026-11-20. Editorial summary by Warship Explorer; confirm current routes before traveling.",
  },
  {
    id: "ship-mikasa",
    slug: "mikasa",
    name: "Mikasa",
    className: "Mikasa class",
    type: "Pre-dreadnought battleship",
    launched: 1900,
    country: "Japan",
    siteSlug: "mikasa-park",
    summary: "Admiral Togo's flagship at the Battle of Tsushima and a rare surviving pre-dreadnought.",
    image: "/placeholder-ship.svg",
  },
  {
    id: "ship-aurora",
    slug: "aurora",
    name: "Aurora",
    className: "Pallada class",
    type: "Protected cruiser",
    launched: 1900,
    country: "Russia",
    siteSlug: "aurora-museum-ship",
    summary: "A turn-of-the-century cruiser remembered for its association with the October Revolution.",
    image: "/placeholder-ship.svg",
  },
  {
    id: "ship-smaland",
    slug: "hswms-smaland",
    name: "HSwMS Småland",
    className: "Halland class",
    type: "Destroyer",
    launched: 1952,
    country: "Sweden",
    siteSlug: "maritiman",
    summary: "A Cold War Swedish destroyer preserved as part of Gothenburg's floating museum fleet.",
    image: "/placeholder-ship.svg",
  },
];
