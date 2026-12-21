import { useCurrentUser } from "@/features/users/hooks/useCurrentUser";

// Undefined while loading. Only decides what the page shows: Convex checks
// the role again in every admin function.
export function useIsAdmin(): boolean | undefined {
  const user = useCurrentUser();
  if (user === undefined) {
    return undefined;
  }
  return user?.role === "admin";
}
