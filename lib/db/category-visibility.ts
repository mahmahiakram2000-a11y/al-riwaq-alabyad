export interface PublicCategoryOrder {
  slug: string;
  sort_order: number;
}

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
 * Applies the database's curated visibility and ordering to local UI metadata.
 * Undefined means no database URL is configured, so the complete local
 * catalogue remains the safe development fallback.
 */
export function filterVisibleGroups<TGroup extends SluggedCategoryGroup>(
  groups: readonly TGroup[],
  publicCatalogue?: readonly PublicCategoryOrder[],
): VisibleCategoryGroup<TGroup>[] {
  if (publicCatalogue === undefined) {
    return groups.map((group) => ({ ...group, categories: [...group.categories] }));
  }

  const orderBySlug = new Map(
    publicCatalogue.map((category) => [category.slug, category.sort_order]),
  );

  return groups
    .filter((group) => orderBySlug.has(group.slug))
    .map((group) => ({
      ...group,
      categories: group.categories
        .filter((category) => orderBySlug.has(category.slug))
        .sort(
          (left, right) =>
            (orderBySlug.get(left.slug) ?? 0) - (orderBySlug.get(right.slug) ?? 0),
        ),
    }))
    .sort(
      (left, right) =>
        (orderBySlug.get(left.slug) ?? 0) - (orderBySlug.get(right.slug) ?? 0),
    );
}
