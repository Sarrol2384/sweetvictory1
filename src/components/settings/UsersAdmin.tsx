"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  changeOwnPassword,
  createAppUser,
  deleteAppUser,
  resetUserPassword,
  setUserBanned,
  setUserRole,
} from "@/app/settings/users-actions";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils";
import {
  APP_ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  roleBadgeTone,
  type AppRole,
} from "@/lib/auth/roles";

type UserRow = {
  id: string;
  email: string;
  fullName: string | null;
  role: AppRole;
  createdAt: string;
  lastSignInAt: string | null;
  banned: boolean;
  emailConfirmed: boolean;
};

export function UsersAdmin({
  configured,
  configError,
  users,
  currentUser,
}: {
  configured: boolean;
  configError: string | null;
  users: UserRow[];
  currentUser: { id: string; email: string; role: AppRole } | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [newUser, setNewUser] = useState({
    email: "",
    password: "",
    fullName: "",
    role: "owner" as AppRole,
  });
  const [ownPassword, setOwnPassword] = useState({ password: "", confirm: "" });
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success: string, onOk?: () => void) => {
    setError(null);
    setMsg(null);
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Failed");
      else {
        setMsg(success);
        onOk?.();
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {(error || msg) && (
        <p className={cn("text-sm font-medium", error ? "text-accent-600" : "text-emerald-700")}>
          {error ?? msg}
        </p>
      )}

      <Card className="overflow-hidden">
        <CardHeader
          title="Change my password"
          subtitle={
            currentUser
              ? `Signed in as ${currentUser.email} · ${ROLE_LABELS[currentUser.role]}`
              : "Signed-in user"
          }
        />
        <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-3">
          <Input
            type="password"
            placeholder="New password (min 8)"
            value={ownPassword.password}
            onChange={(e) => setOwnPassword((f) => ({ ...f, password: e.target.value }))}
            autoComplete="new-password"
          />
          <Input
            type="password"
            placeholder="Confirm password"
            value={ownPassword.confirm}
            onChange={(e) => setOwnPassword((f) => ({ ...f, confirm: e.target.value }))}
            autoComplete="new-password"
          />
          <Button
            type="button"
            variant="accent"
            disabled={isPending}
            onClick={() => {
              if (ownPassword.password !== ownPassword.confirm) {
                setError("Passwords do not match");
                return;
              }
              run(
                () => changeOwnPassword({ password: ownPassword.password }),
                "Your password was updated",
                () => setOwnPassword({ password: "", confirm: "" }),
              );
            }}
          >
            Update password
          </Button>
        </div>
      </Card>

      {!configured && (
        <Card className="border-amber-200 bg-amber-50 p-5">
          <h2 className="font-serif text-lg font-semibold text-brand-800">
            User management needs a service role key
          </h2>
          <p className="mt-2 text-sm text-brand-600">
            Add <code className="rounded bg-white px-1.5 py-0.5 text-xs">SUPABASE_SERVICE_ROLE_KEY</code>{" "}
            to your local <code className="rounded bg-white px-1.5 py-0.5 text-xs">.env</code> (and
            Vercel) from Supabase → Project Settings → API →{" "}
            <strong>service_role</strong> secret. Restart the dev server after saving. You can still
            change your own password above without it.
          </p>
        </Card>
      )}

      {configured && (
        <>
          <Card className="overflow-hidden">
            <CardHeader
              title="Add new user"
              subtitle="Creates a login and assigns an access level"
            />
            <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-5">
              <Input
                placeholder="Full name (optional)"
                value={newUser.fullName}
                onChange={(e) => setNewUser((f) => ({ ...f, fullName: e.target.value }))}
              />
              <Input
                type="email"
                placeholder="Email"
                value={newUser.email}
                onChange={(e) => setNewUser((f) => ({ ...f, email: e.target.value }))}
                autoComplete="off"
              />
              <Input
                type="password"
                placeholder="Temporary password"
                value={newUser.password}
                onChange={(e) => setNewUser((f) => ({ ...f, password: e.target.value }))}
                autoComplete="new-password"
              />
              <Select
                value={newUser.role}
                onChange={(e) =>
                  setNewUser((f) => ({ ...f, role: e.target.value as AppRole }))
                }
                title={ROLE_DESCRIPTIONS[newUser.role]}
              >
                {APP_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </Select>
              <Button
                type="button"
                variant="accent"
                disabled={isPending}
                onClick={() =>
                  run(() => createAppUser(newUser), "User created", () =>
                    setNewUser({ email: "", password: "", fullName: "", role: "owner" }),
                  )
                }
              >
                Add user
              </Button>
            </div>
            <p className="border-t border-brand-100 px-5 py-3 text-xs text-brand-500">
              <strong>Superuser</strong> — full access + this screen.{" "}
              <strong>Owner</strong> — manage agents, policies, register.{" "}
              <strong>View only</strong> — browse/print, no edits. Disable a user if the
              subscription lapses.
            </p>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title="Manage users"
              subtitle={
                configError
                  ? configError
                  : `${users.length} user${users.length === 1 ? "" : "s"}`
              }
            />
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-brand-100 bg-stone-50 text-xs uppercase text-brand-500">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3">Last sign-in</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-100">
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-brand-400">
                        No users found.
                      </td>
                    </tr>
                  )}
                  {users.map((u) => (
                    <tr key={u.id} className="align-top">
                      <td className="px-4 py-3">
                        <div className="font-medium text-brand-800">{u.fullName ?? u.email}</div>
                        {u.fullName && (
                          <div className="text-xs text-brand-500">{u.email}</div>
                        )}
                        {u.id === currentUser?.id && (
                          <Badge tone="amber" className="mt-1">
                            You
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-2">
                          <Badge tone={roleBadgeTone(u.role)}>{ROLE_LABELS[u.role]}</Badge>
                          <Select
                            className="max-w-[10rem] text-xs"
                            value={u.role}
                            disabled={isPending}
                            title={ROLE_DESCRIPTIONS[u.role]}
                            onChange={(e) =>
                              run(
                                () =>
                                  setUserRole({
                                    userId: u.id,
                                    role: e.target.value as AppRole,
                                  }),
                                "Role updated",
                              )
                            }
                          >
                            {APP_ROLES.map((role) => (
                              <option key={role} value={role}>
                                {ROLE_LABELS[role]}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-brand-600">{formatDate(u.createdAt)}</td>
                      <td className="px-4 py-3 text-brand-600">
                        {u.lastSignInAt ? formatDate(u.lastSignInAt) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {u.banned ? (
                          <Badge tone="red">Disabled</Badge>
                        ) : (
                          <Badge tone="green">Active</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex flex-col items-end gap-2">
                          {resetFor === u.id ? (
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              <Input
                                type="password"
                                className="w-40"
                                placeholder="New password"
                                value={resetPassword}
                                onChange={(e) => setResetPassword(e.target.value)}
                              />
                              <Button
                                type="button"
                                variant="primary"
                                disabled={isPending}
                                onClick={() =>
                                  run(
                                    () =>
                                      resetUserPassword({
                                        userId: u.id,
                                        password: resetPassword,
                                      }),
                                    "Password reset",
                                    () => {
                                      setResetFor(null);
                                      setResetPassword("");
                                    },
                                  )
                                }
                              >
                                Save
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                onClick={() => {
                                  setResetFor(null);
                                  setResetPassword("");
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                onClick={() => {
                                  setResetFor(u.id);
                                  setResetPassword("");
                                }}
                              >
                                Reset password
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                disabled={isPending || u.id === currentUser?.id}
                                onClick={() =>
                                  run(
                                    () => setUserBanned(u.id, !u.banned),
                                    u.banned ? "User enabled" : "User disabled",
                                  )
                                }
                              >
                                {u.banned ? "Enable" : "Disable"}
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                className="text-accent-600"
                                disabled={isPending || u.id === currentUser?.id}
                                onClick={() => {
                                  if (!confirm(`Delete user ${u.email}? This cannot be undone.`)) {
                                    return;
                                  }
                                  run(() => deleteAppUser(u.id), "User deleted");
                                }}
                              >
                                Delete
                              </Button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
