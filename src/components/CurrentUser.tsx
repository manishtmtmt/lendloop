"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export default function CurrentUser() {
  const user = useQuery(api.users.getCurrentUser, {});
  if (!user) {
    return null;
  }
  return (
    <p>
      Signed in as {user.name} ({user.role})
    </p>
  );
}
