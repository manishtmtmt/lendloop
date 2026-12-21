"use client";

import { useAdminActions } from "../hooks/useAdminActions";
import { useAllTools } from "../hooks/useAllTools";
import AdminSection from "./AdminSection";
import ConfirmActionButton from "./ConfirmActionButton";

export default function AllTools() {
  const { results, status, loadMore } = useAllTools();
  const { removeTool } = useAdminActions();

  return (
    <AdminSection
      title="All listings"
      emptyText="Nobody has listed a tool yet."
      status={status}
      isEmpty={results.length === 0}
      onLoadMore={loadMore}
    >
      {results.map((tool) => (
        <li
          key={tool._id}
          className="flex items-center justify-between gap-4 px-4 py-3"
        >
          <div>
            <p className="font-medium">{tool.name}</p>
            <p className="text-sm text-zinc-500">
              {tool.category} · {tool.isAvailable ? "Listed" : "Hidden"} · Owned
              by {tool.ownerName}
            </p>
          </div>
          <ConfirmActionButton
            label="Remove"
            variant="danger"
            confirmMessage={`Remove "${tool.name}"? Requests still waiting are declined. This cannot be undone.`}
            onAction={() => removeTool({ toolId: tool._id })}
          />
        </li>
      ))}
    </AdminSection>
  );
}
