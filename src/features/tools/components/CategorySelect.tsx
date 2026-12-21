import Select from "@/components/ui/Select";
import {
  isToolCategory,
  TOOL_CATEGORIES,
  type ToolCategory,
} from "@convex/lib/toolDetails";

type CategorySelectProps = {
  id: string;
  value: ToolCategory | undefined;
  onChange: (category: ToolCategory | undefined) => void;
  // Label for the "no category" choice. Leave it out to require a category.
  emptyLabel?: string;
};

export default function CategorySelect({
  id,
  value,
  onChange,
  emptyLabel,
}: CategorySelectProps) {
  return (
    <Select
      id={id}
      value={value ?? ""}
      onChange={(event) => {
        const selected = event.target.value;
        onChange(isToolCategory(selected) ? selected : undefined);
      }}
    >
      {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
      {TOOL_CATEGORIES.map((category) => (
        <option key={category} value={category}>
          {category}
        </option>
      ))}
    </Select>
  );
}
