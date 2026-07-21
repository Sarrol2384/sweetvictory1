import { ChangePasswordForm } from "@/components/settings/ChangePasswordForm";
import { getAppSession } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  const session = await getAppSession();
  if (!session) redirect("/login");

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-xl flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">Settings</p>
        <h1 className="font-serif text-3xl font-bold text-brand-800">My Account</h1>
        <p className="mt-1 text-sm text-brand-400">
          {session.email} · {ROLE_LABELS[session.role]}
        </p>
      </header>
      <ChangePasswordForm email={session.email} />
    </div>
  );
}
