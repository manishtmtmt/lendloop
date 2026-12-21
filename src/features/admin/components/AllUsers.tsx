"use client";

import { useAdminActions } from "../hooks/useAdminActions";
import { useAllUsers } from "../hooks/useAllUsers";
import AdminSection from "./AdminSection";
import ConfirmActionButton from "./ConfirmActionButton";

export default function AllUsers() {
  const { results, status, loadMore } = useAllUsers();
  const { setTrustedLender } = useAdminActions();

  return (
    <AdminSection
      title="Users"
      emptyText="Nobody has signed up yet."
      status={status}
      isEmpty={results.length === 0}
      onLoadMore={loadMore}
    >
      {results.map((user) => (
        <li
          key={user._id}
          className="flex items-center justify-between gap-4 px-4 py-3"
        >
          <div>
            <p className="font-medium">{user.name}</p>
            <p className="text-sm text-zinc-500">
              {user.role === "admin" ? "Admin" : "User"}
              {user.isTrustedLender && " · Trusted Lender"}
            </p>
          </div>
          <ConfirmActionButton
            label={
              user.isTrustedLender
                ? "Remove Trusted Lender"
                : "Mark as Trusted Lender"
            }
            onAction={() =>
              setTrustedLender({
                userId: user._id,
                isTrustedLender: !user.isTrustedLender,
              })
            }
          />
        </li>
      ))}
    </AdminSection>
  );
}
