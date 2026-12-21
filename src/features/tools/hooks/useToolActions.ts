import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";

// The changes an owner can make to their tools. Convex checks ownership.
export function useToolActions() {
  return {
    createTool: useMutation(api.tools.createTool),
    updateTool: useMutation(api.tools.updateTool),
    deleteTool: useMutation(api.tools.deleteTool),
  };
}
