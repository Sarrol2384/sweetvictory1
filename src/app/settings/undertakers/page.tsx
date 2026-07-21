import { prisma } from "@/lib/prisma";
import { LookupManager } from "@/components/settings/LookupManager";
import { requirePagePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function UndertakersSettingsPage() {
  await requirePagePermission("manageSettings", "/settings/account");
  const rows = await prisma.undertaker.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Undertakers</h1>
        <p className="mt-1 text-sm text-brand-400">Manage undertaker companies.</p>
      </header>
      <LookupManager
        kind="undertaker"
        title="Undertaker list"
        subtitle={`${rows.length} undertakers`}
        rows={rows}
      />
    </div>
  );
}
