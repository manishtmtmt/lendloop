import { auth } from "@clerk/nextjs/server";
import AdminGate from "@/features/admin/components/AdminGate";
import AllLoans from "@/features/admin/components/AllLoans";
import AllTools from "@/features/admin/components/AllTools";
import AllUsers from "@/features/admin/components/AllUsers";
import UserGate from "@/features/users/components/UserGate";

export default async function AdminPage() {
  // Second check, in case the page is ever reached without proxy.ts.
  await auth.protect();

  return (
    <main className="mx-auto w-full max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">Admin</h1>
      <UserGate>
        <AdminGate>
          <AllTools />
          <AllLoans />
          <AllUsers />
        </AdminGate>
      </UserGate>
    </main>
  );
}
