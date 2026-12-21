import { useConvexAuth, usePaginatedQuery } from "convex/react";
import { api } from "@convex/_generated/api";

const PAGE_SIZE = 20;

// The signed-in person's own tools, newest first.
export function useMyTools() {
  const { isAuthenticated } = useConvexAuth();
  const { results, status, loadMore } = usePaginatedQuery(
    api.tools.listMyTools,
    isAuthenticated ? {} : "skip",
    { initialNumItems: PAGE_SIZE },
  );
  return { results, status, loadMore: () => loadMore(PAGE_SIZE) };
}
