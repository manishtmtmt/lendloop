import { clerkMiddleware } from "@clerk/nextjs/server";

// Runs before a page is rendered. Signed-out visitors who open the dashboard
// are sent to sign in. Convex still checks every request for data itself.
export default clerkMiddleware(async (auth, request) => {
  const { pathname } = request.nextUrl;
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes.
    "/(api|trpc)(.*)",
  ],
};
