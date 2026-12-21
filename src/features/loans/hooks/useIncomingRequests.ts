import { useConvexAuth } from "convex/react";
import { api } from "@convex/_generated/api";
import { usePagedList } from "@/hooks/usePagedList";

const PAGE_SIZE = 20;

// Requests to borrow the signed-in person's tools, newest first.
export function useIncomingRequests() {
  const { isAuthenticated } = useConvexAuth();
  return usePagedList(
    api.loans.listIncomingRequests,
    isAuthenticated ? {} : "skip",
    PAGE_SIZE,
  );
}
