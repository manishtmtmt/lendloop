"use client";

import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import ErrorMessage from "@/components/ui/ErrorMessage";
import Input from "@/components/ui/Input";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import { todayDateString } from "@/lib/dates";

type LoanDates = { startDate: string; endDate: string };

type RequestToolFormProps = {
  idPrefix: string;
  onRequest: (dates: LoanDates) => Promise<unknown>;
  onSent: () => void;
  onCancel: () => void;
};

// Asks for the dates. Convex checks them again when the request is saved.
export default function RequestToolForm({
  idPrefix,
  onRequest,
  onSent,
  onCancel,
}: RequestToolFormProps) {
  const today = todayDateString();
  const [dates, setDates] = useState<LoanDates>({
    startDate: today,
    endDate: today,
  });
  const { run, isPending, error } = useAsyncAction(onRequest);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await run(dates)) {
      onSent();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label htmlFor={`${idPrefix}-start`} className="text-sm font-medium">
            From
          </label>
          <Input
            id={`${idPrefix}-start`}
            type="date"
            required
            min={today}
            value={dates.startDate}
            onChange={(event) =>
              setDates({ ...dates, startDate: event.target.value })
            }
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-end`} className="text-sm font-medium">
            To
          </label>
          <Input
            id={`${idPrefix}-end`}
            type="date"
            required
            min={dates.startDate}
            value={dates.endDate}
            onChange={(event) =>
              setDates({ ...dates, endDate: event.target.value })
            }
          />
        </div>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Sending..." : "Send request"}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={isPending}>
          Cancel
        </Button>
      </div>
      <ErrorMessage message={error} />
    </form>
  );
}
