import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";

// The signed-in person's details. Undefined while loading or signed out, and
// null when they are signed in but not saved in Convex yet.
export function useCurrentUser() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(api.users.getCurrentUser, isAuthenticated ? {} : "skip");
}
