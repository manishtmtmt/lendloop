import { ConvexError, v, type ObjectType } from "convex/values";

// The only list of categories. The database, the functions and the forms all
// use it.
export const TOOL_CATEGORIES = [
  "Hand tools",
  "Power tools",
  "Garden",
  "Ladders",
  "Cleaning",
  "Other",
] as const;

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];

export function isToolCategory(value: string): value is ToolCategory {
  return TOOL_CATEGORIES.some((category) => category === value);
}

export const toolCategory = v.union(
  ...TOOL_CATEGORIES.map((category) => v.literal(category)),
);

// The fields an owner fills in for a tool.
export const toolDetailsFields = {
  name: v.string(),
  category: toolCategory,
  description: v.string(),
};

export type ToolDetails = ObjectType<typeof toolDetailsFields>;

export const MAX_TOOL_NAME_LENGTH = 80;
export const MAX_TOOL_DESCRIPTION_LENGTH = 500;

function cleanText(label: string, value: string, maxLength: number): string {
  const text = value.trim();
  if (text === "") {
    throw new ConvexError(`${label} is required.`);
  }
  if (text.length > maxLength) {
    throw new ConvexError(`${label} can have at most ${maxLength} characters.`);
  }
  return text;
}

// Trims the text and refuses anything empty or too long.
export function cleanToolDetails(details: ToolDetails): ToolDetails {
  return {
    name: cleanText("Name", details.name, MAX_TOOL_NAME_LENGTH),
    category: details.category,
    description: cleanText(
      "Description",
      details.description,
      MAX_TOOL_DESCRIPTION_LENGTH,
    ),
  };
}
