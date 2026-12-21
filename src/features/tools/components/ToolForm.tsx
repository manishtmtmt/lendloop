"use client";

import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import ErrorMessage from "@/components/ui/ErrorMessage";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import {
  MAX_TOOL_DESCRIPTION_LENGTH,
  MAX_TOOL_NAME_LENGTH,
  type ToolDetails,
} from "@convex/lib/toolDetails";
import CategorySelect from "./CategorySelect";

const EMPTY_DETAILS: ToolDetails = {
  name: "",
  category: "Hand tools",
  description: "",
};

type ToolFormProps = {
  idPrefix: string;
  initialDetails?: ToolDetails;
  submitLabel: string;
  isPending: boolean;
  error: string | null;
  // Resolves to true when the save worked.
  onSubmit: (details: ToolDetails) => Promise<boolean>;
  onCancel?: () => void;
  clearAfterSubmit?: boolean;
};

// The add and edit form for a tool. Convex checks the input again on save.
export default function ToolForm({
  idPrefix,
  initialDetails = EMPTY_DETAILS,
  submitLabel,
  isPending,
  error,
  onSubmit,
  onCancel,
  clearAfterSubmit = false,
}: ToolFormProps) {
  const [details, setDetails] = useState(initialDetails);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = await onSubmit(details);
    if (saved && clearAfterSubmit) {
      setDetails(EMPTY_DETAILS);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div>
        <label htmlFor={`${idPrefix}-name`} className="text-sm font-medium">
          Name
        </label>
        <Input
          id={`${idPrefix}-name`}
          required
          maxLength={MAX_TOOL_NAME_LENGTH}
          value={details.name}
          onChange={(event) =>
            setDetails({ ...details, name: event.target.value })
          }
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-category`} className="text-sm font-medium">
          Category
        </label>
        <CategorySelect
          id={`${idPrefix}-category`}
          value={details.category}
          onChange={(category) => {
            if (category !== undefined) {
              setDetails({ ...details, category });
            }
          }}
        />
      </div>
      <div>
        <label
          htmlFor={`${idPrefix}-description`}
          className="text-sm font-medium"
        >
          Description
        </label>
        <Textarea
          id={`${idPrefix}-description`}
          required
          rows={3}
          maxLength={MAX_TOOL_DESCRIPTION_LENGTH}
          value={details.description}
          onChange={(event) =>
            setDetails({ ...details, description: event.target.value })
          }
        />
      </div>
      <ErrorMessage message={error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : submitLabel}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
