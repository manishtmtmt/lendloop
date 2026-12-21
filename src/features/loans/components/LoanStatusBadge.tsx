import type { LoanStatus } from "@convex/lib/loanStatus";

const STATUS_STYLES: Record<LoanStatus, { label: string; className: string }> =
  {
    pending: { label: "Pending", className: "bg-amber-100 text-amber-800" },
    approved: { label: "Approved", className: "bg-green-100 text-green-800" },
    declined: { label: "Declined", className: "bg-zinc-200 text-zinc-700" },
    returned: { label: "Returned", className: "bg-blue-100 text-blue-800" },
    overdue: { label: "Overdue", className: "bg-red-100 text-red-800" },
  };

export default function LoanStatusBadge({ status }: { status: LoanStatus }) {
  const { label, className } = STATUS_STYLES[status];
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}
