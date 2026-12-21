import type { PaginationStatus } from "convex/react";
import Button from "./Button";

type LoadMoreButtonProps = {
  status: PaginationStatus;
  onLoadMore: () => void;
};

// Shown under a paginated list while there are more items to load.
export default function LoadMoreButton({
  status,
  onLoadMore,
}: LoadMoreButtonProps) {
  if (status !== "CanLoadMore" && status !== "LoadingMore") {
    return null;
  }
  return (
    <Button
      variant="secondary"
      onClick={onLoadMore}
      disabled={status === "LoadingMore"}
    >
      {status === "LoadingMore" ? "Loading..." : "Load more"}
    </Button>
  );
}
