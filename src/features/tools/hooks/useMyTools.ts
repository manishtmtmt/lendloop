import { useConvexAuth } from "convex/react";
import { api } from "@convex/_generated/api";
import { usePagedList } from "@/hooks/usePagedList";

const PAGE_SIZE = 20;

// The signed-in person's own tools, newest first.
export function useMyTools() {
  const { isAuthenticated } = useConvexAuth();
  return usePagedList(
    api.tools.listMyTools,
    isAuthenticated ? {} : "skip",
    PAGE_SIZE,
  );
}
