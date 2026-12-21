import type { TextareaHTMLAttributes } from "react";
import { FIELD_CLASSES } from "./fieldStyles";

export default function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${FIELD_CLASSES} ${className}`} {...props} />;
}
