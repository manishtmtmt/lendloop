import { ConvexError } from "convex/values";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
export const MAX_LOAN_DAYS = 30;

// A calendar day as "YYYY-MM-DD", the format loans store.
export function toDateString(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

function parseDate(label: string, date: string): number {
  const time = Date.parse(`${date}T00:00:00Z`);
  // The round trip refuses impossible days such as 2027-02-30.
  if (Number.isNaN(time) || toDateString(time) !== date) {
    throw new ConvexError(`${label} must be a real date.`);
  }
  return time;
}

// Refuses a range that is impossible, in the past, backwards or too long.
// `now` is passed in so that the rule is easy to test.
export function checkLoanDates(
  startDate: string,
  endDate: string,
  now: number,
): void {
  const start = parseDate("Start date", startDate);
  const end = parseDate("End date", endDate);

  // Yesterday in UTC, so that "today" is accepted in every time zone.
  if (start < Date.parse(`${toDateString(now - MS_PER_DAY)}T00:00:00Z`)) {
    throw new ConvexError("Start date cannot be in the past.");
  }
  if (end < start) {
    throw new ConvexError("End date must be on or after the start date.");
  }
  if ((end - start) / MS_PER_DAY + 1 > MAX_LOAN_DAYS) {
    throw new ConvexError(`A loan can last at most ${MAX_LOAN_DAYS} days.`);
  }
}

// Two ranges overlap when each one starts before the other ends.
export function datesOverlap(
  a: { startDate: string; endDate: string },
  b: { startDate: string; endDate: string },
): boolean {
  return a.startDate <= b.endDate && b.startDate <= a.endDate;
}
