import { useConvexAuth } from "convex/react";
import { api } from "@convex/_generated/api";
import { usePagedList } from "@/hooks/usePagedList";

const PAGE_SIZE = 20;

// The signed-in person's loan requests, newest first.
export function useMyRequests() {
  const { isAuthenticated } = useConvexAuth();
  return usePagedList(
    api.loans.listMyRequests,
    isAuthenticated ? {} : "skip",
    PAGE_SIZE,
  );
}
