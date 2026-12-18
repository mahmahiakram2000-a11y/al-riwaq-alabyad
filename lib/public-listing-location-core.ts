export type PublicLocationCommune = Readonly<{ code: string; name: string }>;
export type PublicLocationWilaya = Readonly<{
  code: string;
  name: string;
  communes: readonly PublicLocationCommune[];
}>;

export type PublicListingLocation = Readonly<{
  wilayaName: string;
  communeName: string | null;
}>;

/**
 * Resolve public display names from the canonical nested catalog.
 * Commune membership is checked inside the selected wilaya; code prefixes
 * are deliberately not used because administrative codes are not hierarchical.
 */
export function resolvePublicListingLocation(
  wilayaCode: string | null,
  communeCode: string | null,
  catalog: readonly PublicLocationWilaya[],
): PublicListingLocation {
  const wilaya = wilayaCode
    ? catalog.find((candidate) => candidate.code === wilayaCode)
    : undefined;

  if (!wilaya) {
    return { wilayaName: "ولاية غير محددة", communeName: null };
  }

  const commune = communeCode
    ? wilaya.communes.find((candidate) => candidate.code === communeCode)
    : undefined;

  return {
    wilayaName: wilaya.name,
    communeName: commune?.name ?? null,
  };
}
