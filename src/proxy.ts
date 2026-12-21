import { clerkMiddleware } from "@clerk/nextjs/server";

// Pages that need a signed-in person, with everything below them.
const PROTECTED_PATHS = ["/dashboard", "/admin"];

function isProtected(pathname: string): boolean {
  return PROTECTED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

// Runs before a page is rendered. Signed-out visitors who open a protected
// page are sent to sign in. Convex still checks every request for data itself.
export default clerkMiddleware(async (auth, request) => {
  if (isProtected(request.nextUrl.pathname)) {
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
