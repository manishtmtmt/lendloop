import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";

// Sends a request to borrow a tool. Convex checks every rule again.
export function useRequestTool() {
  return useMutation(api.loans.createLoan);
}
