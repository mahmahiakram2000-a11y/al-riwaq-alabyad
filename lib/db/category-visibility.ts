export interface SluggedCategory {
  slug: string;
}

export interface SluggedCategoryGroup<TCategory extends SluggedCategory = SluggedCategory> {
  slug: string;
  categories: readonly TCategory[];
}

export type VisibleCategoryGroup<TGroup extends SluggedCategoryGroup> = Omit<
  TGroup,
  "categories"
> & {
  categories: TGroup["categories"][number][];
};

/**
 * Applies the database's already-filtered public catalogue to the local UI
 * metadata. An undefined set means no database URL is configured, so the
 * complete local catalogue remains the safe development fallback.
 */
export function filterVisibleGroups<TGroup extends SluggedCategoryGroup>(
  groups: readonly TGroup[],
  visibleSlugs?: ReadonlySet<string>,
): VisibleCategoryGroup<TGroup>[] {
  if (visibleSlugs === undefined) {
    return groups.map((group) => ({ ...group, categories: [...group.categories] }));
  }

  return groups
    .filter((group) => visibleSlugs.has(group.slug))
    .map((group) => ({
      ...group,
      categories: group.categories.filter((category) => visibleSlugs.has(category.slug)),
    }));
}
