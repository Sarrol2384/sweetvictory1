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
    <div className="mx-auto max-w-6xl px-6 py-8">
      <header className="mb-6">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Transfers</h1>
        <p className="mt-1 text-sm text-brand-400">
          Internal and external takeovers between undertakers.
        </p>
      </header>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <CardHeader title="Start Internal / External T/Over" />
          <div className="px-5 pb-5">
            <StartTransferForm deceasedOptions={options} undertakers={lookups.undertakers} />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Transfer log" subtitle={`${transfers.length} records`} />
        <div className="divide-y divide-brand-100">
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
