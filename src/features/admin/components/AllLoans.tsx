"use client";

import LoanSummary from "@/features/loans/components/LoanSummary";
import { useAllLoans } from "../hooks/useAllLoans";
import AdminSection from "./AdminSection";

export default function AllLoans() {
  const { results, status, loadMore } = useAllLoans();

  return (
    <AdminSection
      title="All loans"
      emptyText="Nobody has asked to borrow anything yet."
      status={status}
      isEmpty={results.length === 0}
      onLoadMore={loadMore}
    >
      {results.map((loan) => (
        <li key={loan._id} className="px-4 py-3">
          <LoanSummary
            toolName={loan.toolName}
            startDate={loan.startDate}
            endDate={loan.endDate}
            status={loan.status}
            detail={`${loan.ownerName} lends to ${loan.borrowerName}`}
          />
        </li>
      ))}
    </AdminSection>
  );
}
