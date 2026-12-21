"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import type { Id } from "@convex/_generated/dataModel";
import { useRequestTool } from "../hooks/useRequestTool";
import RequestToolForm from "./RequestToolForm";

type RequestToolButtonProps = { toolId: Id<"tools"> };

// "Request" opens the date form. After a request is sent, it says so.
export default function RequestToolButton({ toolId }: RequestToolButtonProps) {
  const requestTool = useRequestTool();
  const [view, setView] = useState<"button" | "form" | "sent">("button");

  if (view === "form") {
    return (
      <RequestToolForm
        idPrefix={`request-${toolId}`}
        onRequest={(dates) => requestTool({ toolId, ...dates })}
        onSent={() => setView("sent")}
        onCancel={() => setView("button")}
      />
    );
  }
  if (view === "sent") {
    return <p className="text-sm text-green-700">Request sent.</p>;
  }
  return (
    <Button variant="secondary" onClick={() => setView("form")}>
      Request
    </Button>
  );
}
