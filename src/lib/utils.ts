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
  const birth = birthDateFromSaId(idNr);
  if (!birth || !dateDeceased) return null;
  return ageInYears(birth, dateDeceased);
}

/** Parse YYMMDD from a South African ID into a Date (local midnight). */
export function birthDateFromSaId(idNr?: string | null): Date | null {
  if (!idNr) return null;
  const digits = idNr.replace(/\D/g, "");
  if (digits.length < 6) return null;
  const yy = parseInt(digits.slice(0, 2), 10);
  const mm = parseInt(digits.slice(2, 4), 10);
  const dd = parseInt(digits.slice(4, 6), 10);
  if (isNaN(yy) || isNaN(mm) || isNaN(dd) || mm < 1 || mm > 12 || dd < 1 || dd > 31) {
    return null;
  }
  const currentShortYear = new Date().getFullYear() % 100;
  const birthYear = yy > currentShortYear ? 1900 + yy : 2000 + yy;
  const birth = new Date(birthYear, mm - 1, dd);
  if (isNaN(birth.getTime())) return null;
  if (birth.getMonth() !== mm - 1 || birth.getDate() !== dd) return null;
  return birth;
}

export function parseDateValue(v?: string | Date | null): Date | null {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

export function ageInYears(
  birth: Date | string | null | undefined,
  asOf: Date | string | null | undefined = new Date(),
): number | null {
  const b = parseDateValue(birth);
  const a = parseDateValue(asOf) ?? new Date();
  if (!b) return null;
  let age = a.getFullYear() - b.getFullYear();
  const m = a.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && a.getDate() < b.getDate())) age--;
  return age >= 0 && age < 130 ? age : null;
}

/** Resolve age from DOB, SA ID, or an explicit age value. */
export function resolveAge(opts: {
  dateOfBirth?: string | Date | null;
  idNr?: string | null;
  age?: number | null;
  asOf?: Date | string | null;
}): number | null {
  const asOf = opts.asOf ?? new Date();
  const fromDob = ageInYears(opts.dateOfBirth, asOf);
  if (fromDob != null) return fromDob;
  const fromId = ageInYears(birthDateFromSaId(opts.idNr), asOf);
  if (fromId != null) return fromId;
  if (opts.age != null && Number.isFinite(opts.age)) return opts.age;
  return null;
}

export function addMonths(date: Date | string, months: number): Date {
  const d = new Date(parseDateValue(date) ?? new Date());
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  // Clamp month overflow (e.g. 31 Jan + 1 month)
  if (d.getDate() < day) d.setDate(0);
  return d;
}

/** Date the person turns `targetAge` (birthday in that year). */
export function dateTurningAge(
  birth: Date | string | null | undefined,
  targetAge: number,
): Date | null {
  const b = parseDateValue(birth);
  if (!b) return null;
  return new Date(b.getFullYear() + targetAge, b.getMonth(), b.getDate());
}

export function daysUntilDate(
  target: Date | string | null | undefined,
  from: Date | string | null | undefined = new Date(),
): number | null {
  const t = parseDateValue(target);
  const f = parseDateValue(from) ?? new Date();
  if (!t) return null;
  const start = new Date(f.getFullYear(), f.getMonth(), f.getDate());
  const end = new Date(t.getFullYear(), t.getMonth(), t.getDate());
  return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
}

export const POLICY_WAITING_MONTHS = 6;
export const DEPENDANT_EXIT_AGE = 21;
export const DEPENDANT_EXIT_WARN_DAYS = 92; // ~3 months

export type DependantAgeAlert =
  | { level: "off"; message: string }
  | { level: "warn"; message: string; daysUntil21: number }
  | null;

export function dependantAgeAlert(opts: {
  dateOfBirth?: string | Date | null;
  idNr?: string | null;
  age?: number | null;
  name?: string;
  asOf?: Date;
}): DependantAgeAlert {
  const asOf = opts.asOf ?? new Date();
  const label = opts.name?.trim() || "This child";
  const birth = parseDateValue(opts.dateOfBirth) ?? birthDateFromSaId(opts.idNr);
  const age = resolveAge({ ...opts, dateOfBirth: birth, asOf });

  if (birth) {
    const turns21 = dateTurningAge(birth, DEPENDANT_EXIT_AGE);
    const days = daysUntilDate(turns21, asOf);
    if (days != null && days <= 0) {
      return {
        level: "off",
        message: `${label} is 21 or older and should come off the policy.`,
      };
    }
    if (days != null && days <= DEPENDANT_EXIT_WARN_DAYS) {
      return {
        level: "warn",
        daysUntil21: days,
        message: `${label} turns 21 in ${days} day${days === 1 ? "" : "s"} and will come off the policy.`,
      };
    }
    return null;
  }

  if (age != null && age >= DEPENDANT_EXIT_AGE) {
    return {
      level: "off",
      message: `${label} is ${age} and should come off the policy (children leave at 21).`,
    };
  }
  if (age != null && age === DEPENDANT_EXIT_AGE - 1) {
    return {
      level: "warn",
      daysUntil21: DEPENDANT_EXIT_WARN_DAYS,
      message: `${label} is 20 — add ID or date of birth to check if they are within 3 months of turning 21.`,
    };
  }
  return null;
}

export function eldestMemberViolation(people: {
  role: string;
  name: string;
  age: number | null;
}[]): string | null {
  const withAge = people.filter((p) => p.age != null) as {
    role: string;
    name: string;
    age: number;
  }[];
  if (withAge.length < 2) return null;
  const main = withAge.find((p) => p.role === "main");
  if (!main) return null;
  const older = withAge
    .filter((p) => p.role !== "main" && p.age > main.age)
    .sort((a, b) => b.age - a.age);
  if (older.length === 0) return null;
  const o = older[0];
  return `The eldest person must be the main member. ${o.name || o.role} (age ${o.age}) is older than the main member (age ${main.age}).`;
}

export const GENDER_LABELS: Record<string, string> = {
  MALE: "Male",
  FEMALE: "Female",
  UNKNOWN: "Unknown",
};
