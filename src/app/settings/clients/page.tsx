import { prisma } from "@/lib/prisma";
import { LookupManager } from "@/components/settings/LookupManager";

export const dynamic = "force-dynamic";

export default async function ClientsSettingsPage() {
  const rows = await prisma.client.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <header className="mb-6">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Clients</h1>
        <p className="mt-1 text-sm text-brand-400">Client funeral homes for reporting filters.</p>
      </header>
      <LookupManager kind="client" title="Client list" subtitle={`${rows.length} clients`} rows={rows} />
    </div>
  );
}
