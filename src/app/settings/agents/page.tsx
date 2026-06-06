import { prisma } from "@/lib/prisma";
import { LookupManager } from "@/components/settings/LookupManager";

export const dynamic = "force-dynamic";

export default async function AgentsSettingsPage() {
  const rows = await prisma.agent.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <header className="mb-6">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Agents</h1>
        <p className="mt-1 text-sm text-brand-400">Manage funeral agents for dropdowns and reports.</p>
      </header>
      <LookupManager kind="agent" title="Agent list" subtitle={`${rows.length} agents`} rows={rows} />
    </div>
  );
}
