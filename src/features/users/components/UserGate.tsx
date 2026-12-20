"use client";

import type { ReactNode } from "react";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { useStoreUser } from "../hooks/useStoreUser";

// Saves the signed-in person, then shows the page. Anything inside this
// component can rely on the person having a row in the users table.
export default function UserGate({ children }: { children: ReactNode }) {
  const error = useStoreUser();
  const user = useCurrentUser();

  if (user) {
    return <>{children}</>;
  }
  if (error !== null) {
    return <p role="alert">{error}</p>;
  }
  return <p>Setting up your account...</p>;
}
