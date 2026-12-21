import { api } from "@convex/_generated/api";
import type { ToolCategory } from "@convex/lib/toolDetails";
import { usePagedList } from "@/hooks/usePagedList";

const PAGE_SIZE = 12;

// Available tools for everyone to see, optionally for one category.
export function usePublicTools(category: ToolCategory | undefined) {
  return usePagedList(api.tools.listTools, { category }, PAGE_SIZE);
}
