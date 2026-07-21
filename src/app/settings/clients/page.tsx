import { prisma } from "@/lib/prisma";
import { LookupManager } from "@/components/settings/LookupManager";
import { requirePagePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ClientsSettingsPage() {
  await requirePagePermission("manageSettings", "/settings/account");
  const rows = await prisma.client.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Clients</h1>
        <p className="mt-1 text-sm text-brand-400">Client funeral homes for reporting filters.</p>
      </header>
      <LookupManager kind="client" title="Client list" subtitle={`${rows.length} clients`} rows={rows} />
    </div>
  );
}
