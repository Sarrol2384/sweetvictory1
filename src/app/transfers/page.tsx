import { getDeceasedList, getLookups, getTransfers } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { StartTransferForm } from "@/components/StartTransferForm";
import { TransferActions } from "@/components/TransferActions";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TransfersPage() {
  const [transfers, inFridge, lookups] = await Promise.all([
    getTransfers(),
    getDeceasedList({ status: "IN_FRIDGE" }),
    getLookups(),
  ]);

  const options = inFridge.map((d) => ({
    id: d.id,
    label: `#${d.tagNo} — ${d.fullNames}`,
  }));

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Transfers</h1>
        <p className="mt-1 text-sm text-brand-400">
          Internal and external takeovers between undertakers.
        </p>
      </header>

      <div className="mb-4 shrink-0 lg:max-w-xl">
        <Card className="overflow-hidden">
          <CardHeader title="Start Internal / External T/Over" />
          <div className="p-5">
            <StartTransferForm deceasedOptions={options} undertakers={lookups.undertakers} />
          </div>
        </Card>
      </div>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0">
          <CardHeader title="Transfer log" subtitle={`${transfers.length} records`} />
        </div>
        <div className="min-h-0 flex-1 divide-y divide-brand-100 overflow-y-auto">
          {transfers.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-brand-400">No transfers yet.</p>
          )}
          {transfers.map((t) => (
            <div key={t.id} className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
              <div>
                <div className="font-medium text-brand-800">
                  #{t.deceased.tagNo} {t.deceased.fullNames}
                </div>
                <div className="mt-1 flex flex-wrap gap-2">
                  <Badge tone={t.transferType === "INTERNAL" ? "blue" : "purple"}>
                    {t.transferType}
                  </Badge>
                  <Badge tone={t.status === "STARTED" ? "amber" : "green"}>{t.status}</Badge>
                </div>
                <div className="mt-2 text-sm text-brand-600">
                  {t.fromUndertaker ?? "-"} &rarr; {t.toUndertaker ?? "-"}
                </div>
                <div className="text-xs text-brand-400">
                  Started {formatDate(t.startedAt)}
                  {t.finalizedAt && ` · Finalized ${formatDate(t.finalizedAt)}`}
                </div>
              </div>
              <TransferActions
                transferId={t.id}
                status={t.status}
                transferType={t.transferType}
              />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
