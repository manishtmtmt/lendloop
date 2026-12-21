import {
  usePaginatedQuery,
  type PaginatedQueryArgs,
  type PaginatedQueryReference,
} from "convex/react";

// A Convex list loaded one page at a time. Every list in the app uses this,
// so "Load more" always fetches the same number of items as the first page.
export function usePagedList<Query extends PaginatedQueryReference>(
  query: Query,
  args: PaginatedQueryArgs<Query> | "skip",
  pageSize: number,
) {
  const { results, status, loadMore } = usePaginatedQuery(query, args, {
    initialNumItems: pageSize,
  });
  return { results, status, loadMore: () => loadMore(pageSize) };
}
