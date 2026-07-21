import { getDeceasedList, getMovements } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { MovementForm } from "@/components/MovementForm";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MovementsPage() {
  const [movements, inFridge] = await Promise.all([
    getMovements(),
    getDeceasedList({ status: "IN_FRIDGE" }),
  ]);

  const options = inFridge.map((d) => ({
    id: d.id,
    label: `#${d.tagNo} — ${d.fullNames}`,
  }));

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Body Movements</h1>
        <p className="mt-1 text-sm text-brand-400">Track movement within the facility.</p>
      </header>

      <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-2">
        <Card className="flex min-h-0 flex-col overflow-hidden lg:max-h-full">
          <div className="shrink-0">
            <CardHeader title="Add Body Movement" subtitle="Record a new movement" />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <MovementForm deceasedOptions={options} />
          </div>
        </Card>

        <Card className="flex min-h-0 flex-col overflow-hidden">
          <div className="shrink-0">
            <CardHeader title="Recent movements" subtitle={`${movements.length} records`} />
          </div>
          <div className="min-h-0 flex-1 divide-y divide-brand-100 overflow-y-auto">
            {movements.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-brand-400">No movements yet.</p>
            )}
            {movements.map((m) => (
              <div key={m.id} className="px-5 py-3">
                <div className="font-medium text-brand-800">
                  #{m.deceased.tagNo} {m.deceased.fullNames}
                </div>
                <div className="text-xs text-brand-500">{formatDate(m.movedAt)}</div>
                <div className="mt-1 text-sm text-brand-600">
                  {m.fromLocation ?? "?"} &rarr; {m.toLocation ?? "?"}
                  {m.reason && ` · ${m.reason}`}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
