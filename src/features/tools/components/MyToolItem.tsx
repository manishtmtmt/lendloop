"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import ErrorMessage from "@/components/ui/ErrorMessage";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import type { ToolDetails } from "@convex/lib/toolDetails";
import ToolForm from "./ToolForm";

export type MyTool = ToolDetails & { _id: string; isAvailable: boolean };

type MyToolItemProps = {
  tool: MyTool;
  onUpdate: (details: ToolDetails, isAvailable: boolean) => Promise<unknown>;
  onDelete: () => Promise<unknown>;
};

// One of the owner's tools: shows it, or the edit form while editing.
export default function MyToolItem({
  tool,
  onUpdate,
  onDelete,
}: MyToolItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const update = useAsyncAction(onUpdate);
  const remove = useAsyncAction(onDelete);
  const details: ToolDetails = {
    name: tool.name,
    category: tool.category,
    description: tool.description,
  };

  if (isEditing) {
    return (
      <ToolForm
        idPrefix={`edit-${tool._id}`}
        initialDetails={details}
        submitLabel="Save"
        isPending={update.isPending}
        error={update.error}
        onSubmit={async (changes) => {
          const saved = await update.run(changes, tool.isAvailable);
          if (saved) {
            setIsEditing(false);
          }
          return saved;
        }}
        onCancel={() => setIsEditing(false)}
      />
    );
  }

  function handleDelete() {
    if (window.confirm(`Delete "${tool.name}"? This cannot be undone.`)) {
      void remove.run();
    }
  }

  const isBusy = update.isPending || remove.isPending;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-medium">{tool.name}</span>
        <span className="text-sm text-zinc-500">
          {tool.category} · {tool.isAvailable ? "Listed" : "Hidden"}
        </span>
      </div>
      <p className="text-sm">{tool.description}</p>
      <ErrorMessage message={update.error ?? remove.error} />
      <div className="flex gap-2">
        <Button
          variant="secondary"
          onClick={() => setIsEditing(true)}
          disabled={isBusy}
        >
          Edit
        </Button>
        <Button
          variant="secondary"
          onClick={() => void update.run(details, !tool.isAvailable)}
          disabled={isBusy}
        >
          {tool.isAvailable ? "Hide" : "List again"}
        </Button>
        <Button variant="danger" onClick={handleDelete} disabled={isBusy}>
          Delete
        </Button>
      </div>
    </div>
  );
}
