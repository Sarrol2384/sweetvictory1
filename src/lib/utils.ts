export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function daysBetween(from: Date | string | null | undefined, to?: Date | string | null): number | null {
  if (!from) return null;
  const a = new Date(from);
  const b = to ? new Date(to) : new Date();
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return null;
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / MS_PER_DAY));
}

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "-";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateShort(d: Date | string | null | undefined): string {
  if (!d) return "-";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function toDateInputValue(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "";
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Estimate age from a South African ID number (YYMMDD...) and date deceased.
 * Falls back to null if the ID cannot be parsed.
 */
export function ageFromIdAndDeath(idNr?: string | null, dateDeceased?: Date | string | null): number | null {
  if (!idNr || idNr.length < 6 || !dateDeceased) return null;
  const yy = parseInt(idNr.slice(0, 2), 10);
  const mm = parseInt(idNr.slice(2, 4), 10);
  const dd = parseInt(idNr.slice(4, 6), 10);
  if (isNaN(yy) || isNaN(mm) || isNaN(dd)) return null;
  const death = new Date(dateDeceased);
  if (isNaN(death.getTime())) return null;
  // Two-digit year heuristic: assume 1900s if > current short year, else 2000s.
  const currentShortYear = new Date().getFullYear() % 100;
  const birthYear = yy > currentShortYear ? 1900 + yy : 2000 + yy;
  const birth = new Date(birthYear, mm - 1, dd);
  if (isNaN(birth.getTime())) return null;
  let age = death.getFullYear() - birth.getFullYear();
  const m = death.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && death.getDate() < birth.getDate())) age--;
  return age >= 0 && age < 130 ? age : null;
}

export const GENDER_LABELS: Record<string, string> = {
  MALE: "Male",
  FEMALE: "Female",
  UNKNOWN: "Unknown",
};
