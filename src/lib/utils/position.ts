interface Placed {
  sort_order: number;
  created_at?: string | null;
  title: string;
}

/** The order an admin chose. Things that share a place go in the order they were added. */
export const byPosition = (a: Placed, b: Placed): number =>
  a.sort_order - b.sort_order || (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.title.localeCompare(b.title);
