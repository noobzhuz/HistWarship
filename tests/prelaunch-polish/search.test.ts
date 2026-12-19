import assert from "node:assert/strict";
import test from "node:test";
import { ShipType } from "@prisma/client";

import { searchCatalog, type SearchableShip, type SearchableSite } from "../../lib/catalog-search";

const sites: SearchableSite[] = [{
  id: "site-1",
  slug: "musee-naval-de-bremon",
  name: "Musée naval de Brémon",
  city: "Brémon",
  region: null,
  country: "France",
  summary: "A museum site.",
  _count: { ships: 1 },
}];

const ships: SearchableShip[] = [{
  id: "ship-1",
  slug: "navire-ecole-bremon",
  name: "Navire-école Brémon",
  alternateNames: ["Le Gardien de l'Atlantique"],
  shipClass: "Élan class",
  type: ShipType.FRIGATE,
  typeLabel: "Training frigate",
  hullNumber: "F-731",
  country: "France",
  nation: "French Navy",
  summary: "A preserved training ship.",
  site: {
    slug: sites[0].slug,
    name: sites[0].name,
    city: sites[0].city,
    region: null,
    country: sites[0].country,
  },
}];

const catalog = { sites, ships };

test("catalog search folds case, composed/decomposed Unicode, and diacritics before filtering", () => {
  for (const query of ["Bremon", "BRÉMON", "Bre\u0301mon"]) {
    const result = searchCatalog(query, catalog);
    assert.equal(result.sites[0]?.slug, sites[0].slug);
    assert.equal(result.ships[0]?.slug, ships[0].slug);
  }
});

test("catalog search supports partial alternate names, hull numbers, and museum-site names", () => {
  assert.equal(searchCatalog("gardien", catalog).ships[0]?.slug, ships[0].slug);
  assert.equal(searchCatalog("f731", catalog).ships[0]?.slug, ships[0].slug);
  assert.equal(searchCatalog("naval de bre", catalog).sites[0]?.slug, sites[0].slug);
  assert.equal(searchCatalog("musee naval", catalog).ships[0]?.slug, ships[0].slug);
});

test("catalog search preserves approved Unicode query aliases", () => {
  const aliasedShip = { ...ships[0], id: "ship-2", slug: "tcg-hizirreis", name: "TCG Hızırreis" };
  assert.equal(searchCatalog("hizirreis", { sites: [], ships: [aliasedShip] }).ships[0]?.slug, aliasedShip.slug);
});
