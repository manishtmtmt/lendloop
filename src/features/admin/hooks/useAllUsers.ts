import { useConvexAuth } from "convex/react";
import { api } from "@convex/_generated/api";
import { usePagedList } from "@/hooks/usePagedList";

const PAGE_SIZE = 20;

// Everyone who has signed up. Admin only.
export function useAllUsers() {
  const { isAuthenticated } = useConvexAuth();
  return usePagedList(
    api.users.listUsers,
    isAuthenticated ? {} : "skip",
    PAGE_SIZE,
  );
}
