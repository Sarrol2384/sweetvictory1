import { redirect } from "next/navigation";
import { getUsersAdminData } from "@/app/settings/users-actions";
import { UsersAdmin } from "@/components/settings/UsersAdmin";

export const dynamic = "force-dynamic";

export default async function UsersSettingsPage() {
  const data = await getUsersAdminData();

  if (!data.allowed) {
    redirect("/");
  }

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">Settings</p>
        <h1 className="font-serif text-3xl font-bold text-brand-800">User Administration</h1>
        <p className="mt-1 text-sm text-brand-400">
          Superuser only — add staff, assign roles, reset passwords, and disable accounts
          (e.g. unpaid subscription).
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        <UsersAdmin
          configured={data.configured}
          configError={data.error}
          users={data.users}
          currentUser={data.currentUser}
        />
      </div>
    </div>
  );
}
