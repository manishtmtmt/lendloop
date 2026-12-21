import { auth } from "@clerk/nextjs/server";
import AdminLink from "@/features/admin/components/AdminLink";
import IncomingRequests from "@/features/loans/components/IncomingRequests";
import MyRequests from "@/features/loans/components/MyRequests";
import MyListings from "@/features/tools/components/MyListings";
import CurrentUser from "@/features/users/components/CurrentUser";
import UserGate from "@/features/users/components/UserGate";

export default async function DashboardPage() {
  // Second check, in case the page is ever reached without proxy.ts.
  await auth.protect();

  return (
    <main className="mx-auto w-full max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="mt-4">
        <UserGate>
          <CurrentUser />
          <AdminLink />
          <MyListings />
          <MyRequests />
          <IncomingRequests />
        </UserGate>
      </div>
    </main>
  );
}
