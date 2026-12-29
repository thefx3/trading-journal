/** Supabase returns at most 1000 rows per request, without an error. */
const PAGE_SIZE = 1000;

type Page = {
  data: unknown[] | null;
  error: unknown;
  count: number | null;
};

/**
 * Every row of a query. `page` must ask for the exact count and sort by a
 * unique column last, so that no row moves from one page to another.
 */
export async function fetchAll<Row>(
  page: (from: number, to: number) => PromiseLike<Page>,
): Promise<Row[]> {
  const rowsOf = ({ data, error }: Page) => {
    if (error) throw error;
    return (data ?? []) as Row[];
  };
  const first = await page(0, PAGE_SIZE - 1);
  const rows = rowsOf(first);
  const total = first.count ?? rows.length;
  if (!rows.length || rows.length >= total) return rows;
  // The project can be set to return fewer rows than asked.
  const size = rows.length;
  const others = await Promise.all(
    Array.from({ length: Math.ceil(total / size) - 1 }, (_, index) =>
      page((index + 1) * size, (index + 2) * size - 1),
    ),
  );
  const all = [...rows, ...others.flatMap(rowsOf)];
  if (all.length < total) throw new Error("Some rows could not be loaded.");
  return all;
}
