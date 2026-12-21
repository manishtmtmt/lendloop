import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";

// The admin's changes. Convex checks the admin role again for each one.
export function useAdminActions() {
  return {
    removeTool: useMutation(api.tools.removeTool),
    setTrustedLender: useMutation(api.users.setTrustedLender),
  };
}
