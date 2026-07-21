import { createClient } from "@/lib/supabase/server";
import {
  hasPermission,
  resolveAppRole,
  type AppRole,
  type Permission,
} from "@/lib/auth/roles";
import { redirect } from "next/navigation";

export type AppSession = {
  id: string;
  email: string;
  fullName: string | null;
  role: AppRole;
};

export async function getAppSession(): Promise<AppSession | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const fullName =
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name) ||
    null;

  return {
    id: user.id,
    email: user.email ?? "",
    fullName,
    role: resolveAppRole(user.email, user.app_metadata as Record<string, unknown>),
  };
}

export async function requirePermission(permission: Permission): Promise<
  | { ok: true; session: AppSession }
  | { ok: false; error: string }
> {
  const session = await getAppSession();
  if (!session) {
    return { ok: false, error: "You must be signed in." };
  }
  if (!hasPermission(session.role, permission)) {
    return {
      ok: false,
      error:
        permission === "manageUsers"
          ? "Only a superuser can manage users."
          : "You do not have permission for this action (view-only account).",
    };
  }
  return { ok: true, session };
}

/** Redirect away if the signed-in user lacks a page-level permission. */
export async function requirePagePermission(
  permission: Permission,
  fallback: string = "/",
): Promise<AppSession> {
  const auth = await requirePermission(permission);
  if (!auth.ok) redirect(fallback);
  return auth.session;
}
