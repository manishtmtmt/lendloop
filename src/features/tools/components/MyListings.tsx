"use client";

import LoadMoreButton from "@/components/ui/LoadMoreButton";
import type { Id } from "@convex/_generated/dataModel";
import type { ToolDetails } from "@convex/lib/toolDetails";
import { useMyTools } from "../hooks/useMyTools";
import { useToolActions } from "../hooks/useToolActions";
import AddToolForm from "./AddToolForm";
import MyToolItem from "./MyToolItem";

// The owner's tools, with forms to add, edit, hide and delete them.
export default function MyListings() {
  const { results, status, loadMore } = useMyTools();
  const { createTool, updateTool, deleteTool } = useToolActions();

  const updateFor =
    (toolId: Id<"tools">) => (details: ToolDetails, isAvailable: boolean) =>
      updateTool({ toolId, ...details, isAvailable });

  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">My listings</h2>

      <div className="mt-4 rounded-md border p-4">
        <h3 className="mb-3 font-medium">Add a tool</h3>
        <AddToolForm onCreate={createTool} />
      </div>

      {status === "LoadingFirstPage" ? (
        <p className="mt-4">Loading your tools...</p>
      ) : results.length === 0 ? (
        <p className="mt-4">You have not listed any tools yet.</p>
      ) : (
        <ul className="mt-4 divide-y rounded-md border">
          {results.map((tool) => (
            <li key={tool._id} className="p-4">
              <MyToolItem
                tool={tool}
                onUpdate={updateFor(tool._id)}
                onDelete={() => deleteTool({ toolId: tool._id })}
              />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        <LoadMoreButton status={status} onLoadMore={loadMore} />
      </div>
    </section>
  );
}
