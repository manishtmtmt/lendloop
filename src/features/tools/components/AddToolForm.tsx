"use client";

import { useAsyncAction } from "@/hooks/useAsyncAction";
import type { ToolDetails } from "@convex/lib/toolDetails";
import ToolForm from "./ToolForm";

type AddToolFormProps = {
  onCreate: (details: ToolDetails) => Promise<unknown>;
};

export default function AddToolForm({ onCreate }: AddToolFormProps) {
  const { run, isPending, error } = useAsyncAction(onCreate);
  return (
    <ToolForm
      idPrefix="new-tool"
      submitLabel="Add tool"
      isPending={isPending}
      error={error}
      onSubmit={run}
      clearAfterSubmit
    />
  );
}
