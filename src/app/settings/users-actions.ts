"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import { requirePermission, getAppSession } from "@/lib/auth/session";
import { resolveAppRole } from "@/lib/auth/roles";
import { z } from "zod";

export type ActionResult = { ok: boolean; error?: string };

const createUserSchema = z.object({
  email: z.string().trim().email("Valid email required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  fullName: z.string().trim().optional(),
  role: z.enum(["superuser", "owner", "viewer"]),
});

const resetPasswordSchema = z.object({
  userId: z.string().uuid(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const changeOwnPasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const setRoleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["superuser", "owner", "viewer"]),
});

function revalidateUsers() {
  revalidatePath("/settings/users");
}

export async function getUsersAdminData() {
  const auth = await requirePermission("manageUsers");
  if (!auth.ok) {
    return {
      allowed: false as const,
      configured: false,
      error: auth.error,
      users: [],
      currentUser: null,
    };
  }

  if (!adminConfigured()) {
    return {
      allowed: true as const,
      configured: false,
      error: null,
      users: [],
      currentUser: {
        id: auth.session.id,
        email: auth.session.email,
        role: auth.session.role,
      },
    };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      allowed: true as const,
      configured: false,
      error: "Admin client unavailable.",
      users: [],
      currentUser: {
        id: auth.session.id,
        email: auth.session.email,
        role: auth.session.role,
      },
    };
  }

  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (error) {
    return {
      allowed: true as const,
      configured: true,
      error: error.message,
      users: [],
      currentUser: {
        id: auth.session.id,
        email: auth.session.email,
        role: auth.session.role,
      },
    };
  }

  const users = (data.users ?? [])
    .map((u) => {
      const role = resolveAppRole(u.email, u.app_metadata as Record<string, unknown>);
      return {
        id: u.id,
        email: u.email ?? "",
        fullName:
          (typeof u.user_metadata?.full_name === "string" && u.user_metadata.full_name) ||
          (typeof u.user_metadata?.name === "string" && u.user_metadata.name) ||
          null,
        role,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at ?? null,
        banned: Boolean(u.banned_until && new Date(u.banned_until) > new Date()),
        emailConfirmed: Boolean(u.email_confirmed_at),
      };
    })
    .sort((a, b) => a.email.localeCompare(b.email));

  return {
    allowed: true as const,
    configured: true,
    error: null as string | null,
    users,
    currentUser: {
      id: auth.session.id,
      email: auth.session.email,
      role: auth.session.role,
    },
  };
}

export async function createAppUser(raw: Record<string, unknown>): Promise<ActionResult> {
  const auth = await requirePermission("manageUsers");
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = createUserSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      error: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server.",
    };
  }

  const { email, password, fullName, role } = parsed.data;
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: fullName ? { full_name: fullName } : undefined,
    app_metadata: { role },
  });

  if (error) return { ok: false, error: error.message };
  revalidateUsers();
  return { ok: true };
}

export async function setUserRole(raw: Record<string, unknown>): Promise<ActionResult> {
  const auth = await requirePermission("manageUsers");
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = setRoleSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }

  if (parsed.data.userId === auth.session.id && parsed.data.role !== "superuser") {
    return { ok: false, error: "You cannot remove your own superuser role." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      error: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server.",
    };
  }

  const { data: existing, error: getError } = await admin.auth.admin.getUserById(
    parsed.data.userId,
  );
  if (getError || !existing.user) {
    return { ok: false, error: getError?.message ?? "User not found." };
  }

  const { error } = await admin.auth.admin.updateUserById(parsed.data.userId, {
    app_metadata: {
      ...(existing.user.app_metadata ?? {}),
      role: parsed.data.role,
    },
  });
  if (error) return { ok: false, error: error.message };
  revalidateUsers();
  return { ok: true };
}

export async function resetUserPassword(raw: Record<string, unknown>): Promise<ActionResult> {
  const auth = await requirePermission("manageUsers");
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      error: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server.",
    };
  }

  const { error } = await admin.auth.admin.updateUserById(parsed.data.userId, {
    password: parsed.data.password,
  });
  if (error) return { ok: false, error: error.message };
  revalidateUsers();
  return { ok: true };
}

export async function setUserBanned(userId: string, banned: boolean): Promise<ActionResult> {
  const auth = await requirePermission("manageUsers");
  if (!auth.ok) return { ok: false, error: auth.error };

  if (userId === auth.session.id) {
    return { ok: false, error: "You cannot disable your own account." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      error: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server.",
    };
  }

  const { error } = await admin.auth.admin.updateUserById(userId, {
    ban_duration: banned ? "876000h" : "none",
  });
  if (error) return { ok: false, error: error.message };
  revalidateUsers();
  return { ok: true };
}

export async function deleteAppUser(userId: string): Promise<ActionResult> {
  const auth = await requirePermission("manageUsers");
  if (!auth.ok) return { ok: false, error: auth.error };

  if (userId === auth.session.id) {
    return { ok: false, error: "You cannot delete your own account." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      error: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server.",
    };
  }

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return { ok: false, error: error.message };
  revalidateUsers();
  return { ok: true };
}

/** Change password for the currently signed-in user (any role). */
export async function changeOwnPassword(raw: Record<string, unknown>): Promise<ActionResult> {
  const session = await getAppSession();
  if (!session) return { ok: false, error: "You must be signed in." };

  const parsed = changeOwnPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
