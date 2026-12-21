import { usePaginatedQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { ToolCategory } from "@convex/lib/toolDetails";

const PAGE_SIZE = 12;

// Available tools for everyone to see, optionally for one category.
export function usePublicTools(category: ToolCategory | undefined) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.tools.listTools,
    { category },
    { initialNumItems: PAGE_SIZE },
  );
  return { results, status, loadMore: () => loadMore(PAGE_SIZE) };
}
