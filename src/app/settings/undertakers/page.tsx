import { prisma } from "@/lib/prisma";
import { LookupManager } from "@/components/settings/LookupManager";

export const dynamic = "force-dynamic";

export default async function UndertakersSettingsPage() {
  const rows = await prisma.undertaker.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <header className="mb-6">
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
