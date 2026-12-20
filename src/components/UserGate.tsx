"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../convex/_generated/api";

// Saves the signed-in person in Convex, then shows the page. Anything inside
// this component can rely on the person having a row in the users table.
export default function UserGate({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useConvexAuth();
  const storeUser = useMutation(api.users.storeUser);
  const user = useQuery(
    api.users.getCurrentUser,
    isAuthenticated ? {} : "skip",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    storeUser({}).catch((cause: unknown) => {
      setError(
        cause instanceof ConvexError && typeof cause.data === "string"
          ? cause.data
          : "We could not set up your account. Please reload the page.",
      );
    });
  }, [isAuthenticated, storeUser]);

  if (user) {
    return <>{children}</>;
  }
  if (error !== null) {
    return <p role="alert">{error}</p>;
  }
  return <p>Setting up your account...</p>;
}
