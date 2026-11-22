import imageAttributions from "@/content/image-attributions.json";

export type ImageAttribution = {
  entityType: "ship" | "museumSite";
  entitySlug: string;
  creator: string;
  imageTitle: string;
  altText: string;
  sourcePageUrl: string;
  originalSourceUrl: string | null;
  originalAssetUrl: string;
  licenseName: string;
  licenseUrl: string;
  derivativeLicenseName?: string;
  derivativeLicenseUrl?: string;
  attributionText: string;
  changes: string;
  retrievedAt: string;
  photographedAt: string;
  sourceDimensions: string;
  outputDimensions: string;
  displayFit?: "cover" | "contain";
};

const attributionByPath = imageAttributions as Record<string, ImageAttribution>;

export const getImageAttribution = (imagePath: string | null | undefined) =>
  imagePath ? attributionByPath[imagePath] ?? null : null;

export const getHeroImageAltText = (
  imagePath: string | null | undefined,
  fallbackAltText: string,
) => getImageAttribution(imagePath)?.altText ?? fallbackAltText;

export const getHeroImageObjectClass = (imagePath: string | null | undefined) =>
  getImageAttribution(imagePath)?.displayFit === "contain"
    ? "object-contain lg:object-cover"
    : "object-cover";

export const imageAttributionEntries = Object.entries(attributionByPath);
