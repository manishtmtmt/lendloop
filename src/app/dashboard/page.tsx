import { auth } from "@clerk/nextjs/server";
import AuthStatus from "@/components/AuthStatus";

export default async function DashboardPage() {
  // Second check, in case the page is ever reached without proxy.ts.
  await auth.protect();

  return (
    <main className="mx-auto w-full max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <AuthStatus />
    </main>
  );
}
