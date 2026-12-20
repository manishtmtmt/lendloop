import { useEffect, useState } from "react";
import { useConvexAuth, useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@convex/_generated/api";

const FALLBACK_ERROR =
  "We could not set up your account. Please reload the page.";

// Saves the signed-in person in Convex. Returns an error message to show, or
// null if nothing has gone wrong.
export function useStoreUser(): string | null {
  const { isAuthenticated } = useConvexAuth();
  const storeUser = useMutation(api.users.storeUser);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    storeUser({}).catch((cause: unknown) => {
      const isKnownError =
        cause instanceof ConvexError && typeof cause.data === "string";
      setError(isKnownError ? cause.data : FALLBACK_ERROR);
    });
  }, [isAuthenticated, storeUser]);

  return error;
}
