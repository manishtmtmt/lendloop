"use client";

import PublicToolList from "@/features/tools/components/PublicToolList";
import { useCurrentUser } from "@/features/users/hooks/useCurrentUser";
import RequestToolButton from "./RequestToolButton";

// The public tool list, plus a "Request" button for signed-in people.
export default function BorrowableToolList() {
  const user = useCurrentUser();

  return (
    <PublicToolList
      renderToolAction={
        user
          ? (tool) =>
              tool.isOwnTool ? (
                <span className="text-sm text-zinc-500">Your tool</span>
              ) : (
                <RequestToolButton toolId={tool._id} />
              )
          : undefined
      }
    />
  );
}
