import { getImageAttribution } from "./image-attributions";

export const coverSelect = { id: true, slug: true, name: true, heroImageUrl: true } as const;

export function eligibleCover(ship: { id: string; slug: string; name: string; heroImageUrl: string | null } | null) {
  if (!ship?.heroImageUrl) return null;
  const credit = getImageAttribution(ship.heroImageUrl);
  if (credit?.entityType !== "ship" || credit.entitySlug !== ship.slug || !credit.sourcePageUrl || !credit.licenseUrl) return null;
  const { creator, licenseName, licenseUrl, sourcePageUrl } = credit;
  return {
    id: ship.id, name: ship.name, slug: ship.slug, image: ship.heroImageUrl,
    creator, licenseName, licenseUrl, sourcePageUrl,
  };
}

export type Cover = NonNullable<ReturnType<typeof eligibleCover>>;
