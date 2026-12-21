import type { LoanStatus } from "@convex/lib/loanStatus";
import { formatDate } from "@/lib/dates";
import LoanStatusBadge from "./LoanStatusBadge";

type LoanSummaryProps = {
  toolName: string;
  startDate: string;
  endDate: string;
  status: LoanStatus;
  // Extra line under the dates, such as who asked.
  detail?: string;
};

// The tool, the dates and the status: shared by both request lists.
export default function LoanSummary({
  toolName,
  startDate,
  endDate,
  status,
  detail,
}: LoanSummaryProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-medium">{toolName}</p>
        <p className="text-sm text-zinc-500">
          {formatDate(startDate)} to {formatDate(endDate)}
        </p>
        {detail && <p className="text-sm text-zinc-500">{detail}</p>}
      </div>
      <LoanStatusBadge status={status} />
    </div>
  );
}
