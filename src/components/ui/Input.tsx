import type { InputHTMLAttributes } from "react";
import { FIELD_CLASSES } from "./fieldStyles";

export default function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${FIELD_CLASSES} ${className}`} {...props} />;
}
