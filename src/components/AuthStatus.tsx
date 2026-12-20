"use client";

import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";

// Shows whether Convex itself, not only Clerk, has accepted the sign-in.
export default function AuthStatus() {
  return (
    <div className="mt-4">
      <AuthLoading>Checking your sign-in with Convex...</AuthLoading>
      <Authenticated>Convex has verified your sign-in.</Authenticated>
      <Unauthenticated>Convex could not verify your sign-in.</Unauthenticated>
    </div>
  );
}
