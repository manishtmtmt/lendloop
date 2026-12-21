"use client";

import LoadMoreButton from "@/components/ui/LoadMoreButton";
import { useIncomingRequests } from "../hooks/useIncomingRequests";
import { useLoanActions } from "../hooks/useLoanActions";
import LoanActionButtons from "./LoanActionButtons";
import LoanSummary from "./LoanSummary";

// Requests for the signed-in person's tools, with approve, decline and
// return buttons.
export default function IncomingRequests() {
  const { results, status, loadMore } = useIncomingRequests();
  const loanActions = useLoanActions();

  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">Incoming requests</h2>

      {status === "LoadingFirstPage" ? (
        <p className="mt-4">Loading requests for your tools...</p>
      ) : results.length === 0 ? (
        <p className="mt-4">Nobody has asked to borrow your tools yet.</p>
      ) : (
        <ul className="mt-4 divide-y rounded-md border">
          {results.map((loan) => (
            <li key={loan._id} className="flex flex-col gap-3 px-4 py-3">
              <LoanSummary
                toolName={loan.toolName}
                startDate={loan.startDate}
                endDate={loan.endDate}
                status={loan.status}
                detail={`Requested by ${loan.borrowerName}`}
              />
              <LoanActionButtons
                status={loan.status}
                onAction={(action) => loanActions[action]({ loanId: loan._id })}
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
