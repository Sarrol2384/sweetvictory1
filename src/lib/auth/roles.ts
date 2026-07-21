/**
 * App roles (stored in Supabase Auth app_metadata.role — not editable by the user).
 *
 * - superuser: full access + User Administration (disable accounts, assign roles)
 * - owner: day-to-day operations (agents, policies, register writes)
 * - viewer: read-only
 */
export const APP_ROLES = ["superuser", "owner", "viewer"] as const;
export type AppRole = (typeof APP_ROLES)[number];

export const ROLE_LABELS: Record<AppRole, string> = {
  superuser: "Superuser",
  owner: "Owner",
  viewer: "View only",
};

export const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  superuser: "Full access, including user admin and disabling accounts",
  owner: "Manage agents, policies, register, and settings (not users)",
  viewer: "Browse and print only — cannot change data",
};

export type Permission =
  | "read"
  | "write"
  | "manageSettings"
  | "manageUsers";

const ROLE_PERMISSIONS: Record<AppRole, readonly Permission[]> = {
  superuser: ["read", "write", "manageSettings", "manageUsers"],
  owner: ["read", "write", "manageSettings"],
  viewer: ["read"],
};

/** Emails in SUPERUSER_EMAILS always resolve as superuser. */
export function superuserEmails(): string[] {
  return (process.env.SUPERUSER_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && (APP_ROLES as readonly string[]).includes(value);
}

/**
 * Resolve role from app_metadata, with SUPERUSER_EMAILS override.
 * Missing role defaults to owner so existing staff keep write access until assigned.
 */
export function resolveAppRole(
  email: string | null | undefined,
  appMetadata: Record<string, unknown> | null | undefined,
): AppRole {
  const normalized = (email ?? "").trim().toLowerCase();
  if (normalized && superuserEmails().includes(normalized)) {
    return "superuser";
  }
  const raw = appMetadata?.role;
  if (isAppRole(raw)) return raw;
  return "owner";
}

export function hasPermission(role: AppRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function roleBadgeTone(role: AppRole): "purple" | "blue" | "neutral" {
  if (role === "superuser") return "purple";
  if (role === "owner") return "blue";
  return "neutral";
}
