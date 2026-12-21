import type { ReactNode } from "react";
import type { PaginationStatus } from "convex/react";
import LoadMoreButton from "@/components/ui/LoadMoreButton";

type AdminSectionProps = {
  title: string;
  emptyText: string;
  status: PaginationStatus;
  isEmpty: boolean;
  onLoadMore: () => void;
  children: ReactNode;
};

// A titled list with loading, empty and "Load more" states.
export default function AdminSection({
  title,
  emptyText,
  status,
  isEmpty,
  onLoadMore,
  children,
}: AdminSectionProps) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">{title}</h2>
      {status === "LoadingFirstPage" ? (
        <p className="mt-4">Loading...</p>
      ) : isEmpty ? (
        <p className="mt-4">{emptyText}</p>
      ) : (
        <ul className="mt-4 divide-y rounded-md border">{children}</ul>
      )}
      <div className="mt-4">
        <LoadMoreButton status={status} onLoadMore={onLoadMore} />
      </div>
    </section>
  );
}
