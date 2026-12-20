"use client";

import { useCurrentUser } from "../hooks/useCurrentUser";

export default function CurrentUser() {
  const user = useCurrentUser();
  if (!user) {
    return null;
  }
  return (
    <p>
      Signed in as {user.name} ({user.role})
    </p>
  );
}
