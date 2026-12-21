"use client";

import { useState, type ReactNode } from "react";
import LoadMoreButton from "@/components/ui/LoadMoreButton";
import type { Id } from "@convex/_generated/dataModel";
import type { ToolCategory } from "@convex/lib/toolDetails";
import { usePublicTools } from "../hooks/usePublicTools";
import CategorySelect from "./CategorySelect";

type ToolActionProps = { _id: Id<"tools">; isOwnTool: boolean };

type PublicToolListProps = {
  // Extra controls for each tool, such as "Request" for signed-in people.
  renderToolAction?: (tool: ToolActionProps) => ReactNode;
};

export default function PublicToolList({
  renderToolAction,
}: PublicToolListProps) {
  const [category, setCategory] = useState<ToolCategory | undefined>();
  const { results, status, loadMore } = usePublicTools(category);

  return (
    <section className="mt-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">Tools to borrow</h2>
        <label htmlFor="category-filter" className="sr-only">
          Category
        </label>
        <div className="w-48">
          <CategorySelect
            id="category-filter"
            value={category}
            onChange={setCategory}
            emptyLabel="All categories"
          />
        </div>
      </div>

      {status === "LoadingFirstPage" ? (
        <p className="mt-4">Loading tools...</p>
      ) : results.length === 0 ? (
        <p className="mt-4">No tools here yet.</p>
      ) : (
        <ul className="mt-4 divide-y rounded-md border">
          {results.map((tool) => (
            <li key={tool._id} className="flex flex-col gap-2 px-4 py-3">
              <div className="flex items-center justify-between gap-4">
                <span className="font-medium">{tool.name}</span>
                <span className="text-sm text-zinc-500">{tool.category}</span>
              </div>
              {renderToolAction?.(tool)}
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
