import { prisma } from "@/lib/prisma";
import { LookupManager } from "@/components/settings/LookupManager";

export const dynamic = "force-dynamic";

export default async function CollectPlacesSettingsPage() {
  const rows = await prisma.collectPlace.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <header className="mb-6">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Collect Places</h1>
        <p className="mt-1 text-sm text-brand-400">Hospitals, residences, and collection locations.</p>
      </header>
      <LookupManager
        kind="collectPlace"
        title="Collect place list"
        subtitle={`${rows.length} places`}
        rows={rows}
      />
    </div>
  );
}
