"use client";

import type { ReactNode } from "react";
import { useIsAdmin } from "../hooks/useIsAdmin";

// Shows the admin page only to admins.
export default function AdminGate({ children }: { children: ReactNode }) {
  const isAdmin = useIsAdmin();
  if (isAdmin === undefined) {
    return <p>Checking your access...</p>;
  }
  if (!isAdmin) {
    return <p role="alert">This page is for admins only.</p>;
  }
  return <>{children}</>;
}
