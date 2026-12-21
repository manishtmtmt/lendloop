import type { SelectHTMLAttributes } from "react";
import { FIELD_CLASSES } from "./fieldStyles";

export default function Select({
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${FIELD_CLASSES} ${className}`} {...props} />;
}
