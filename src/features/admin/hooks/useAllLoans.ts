import { useConvexAuth } from "convex/react";
import { api } from "@convex/_generated/api";
import { usePagedList } from "@/hooks/usePagedList";

const PAGE_SIZE = 20;

// Every loan, newest first. Admin only.
export function useAllLoans() {
  const { isAuthenticated } = useConvexAuth();
  return usePagedList(
    api.loans.listAllLoans,
    isAuthenticated ? {} : "skip",
    PAGE_SIZE,
  );
}
