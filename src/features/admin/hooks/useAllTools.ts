import { useConvexAuth } from "convex/react";
import { api } from "@convex/_generated/api";
import { usePagedList } from "@/hooks/usePagedList";

const PAGE_SIZE = 20;

// Every tool, newest first. Admin only.
export function useAllTools() {
  const { isAuthenticated } = useConvexAuth();
  return usePagedList(
    api.tools.listAllTools,
    isAuthenticated ? {} : "skip",
    PAGE_SIZE,
  );
}
