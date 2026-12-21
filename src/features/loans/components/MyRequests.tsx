"use client";

import LoadMoreButton from "@/components/ui/LoadMoreButton";
import { useMyRequests } from "../hooks/useMyRequests";
import LoanSummary from "./LoanSummary";

// The tools the signed-in person asked to borrow, and where each request is.
export default function MyRequests() {
  const { results, status, loadMore } = useMyRequests();

  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">My requests</h2>

      {status === "LoadingFirstPage" ? (
        <p className="mt-4">Loading your requests...</p>
      ) : results.length === 0 ? (
        <p className="mt-4">
          You have not asked to borrow anything yet. Pick a tool on the home
          page.
        </p>
      ) : (
        <ul className="mt-4 divide-y rounded-md border">
          {results.map((loan) => (
            <li key={loan._id} className="px-4 py-3">
              <LoanSummary
                toolName={loan.toolName}
                startDate={loan.startDate}
                endDate={loan.endDate}
                status={loan.status}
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
