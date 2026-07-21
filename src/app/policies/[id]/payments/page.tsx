import Link from "next/link";
import { notFound } from "next/navigation";
import { getMemberPayments } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { formatMoney, MONTH_LABELS } from "@/lib/schema";
import { formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MemberPaymentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numId = parseInt(id, 10);
  if (isNaN(numId)) notFound();

  const data = await getMemberPayments(numId);
  if (!data) notFound();

  const { holder, payments, totalPaid } = data;

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="mb-4 flex shrink-0 flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href={`/policies/${holder.id}`}
            className="text-sm text-brand-400 hover:text-brand-600"
          >
            ← {holder.fullName}
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-bold text-brand-800">
            Member&apos;s Payments
          </h1>
          <p className="mt-1 text-sm text-brand-400">
            {holder.polNr}
            {holder.agentLabel ? ` · ${holder.agentLabel}` : ""}
            {" · "}
            {payments.length} payment{payments.length === 1 ? "" : "s"}
            {" · Total "}
            {formatMoney(totalPaid)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href={`/policies/${holder.id}/fees`} variant="outline">
            Add fees
          </LinkButton>
          <LinkButton href={`/policies/${holder.id}/payments/new`} variant="accent">
            + New receipt
          </LinkButton>
        </div>
      </header>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0">
          <CardHeader
            title="Payment history"
            subtitle="Receipts and monthly fees for this membership"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-brand-100 bg-stone-50 text-xs uppercase tracking-wide text-brand-500 shadow-sm">
              <tr>
                <th className="bg-stone-50 px-4 py-3">Date</th>
                <th className="bg-stone-50 px-4 py-3">Amount</th>
                <th className="bg-stone-50 px-4 py-3">Receipt</th>
                <th className="bg-stone-50 px-4 py-3">Period</th>
                <th className="bg-stone-50 px-4 py-3">Method</th>
                <th className="bg-stone-50 px-4 py-3">Premie</th>
                <th className="bg-stone-50 px-4 py-3">Policy #</th>
                <th className="bg-stone-50 px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100 bg-white">
              {payments.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-brand-400">
                    No payments yet. Create a receipt or add fees.
                  </td>
                </tr>
              )}
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-brand-50/70">
                  <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                    {formatDateShort(p.paymentDate)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-medium text-brand-800">
                    {formatMoney(p.amount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-brand-600">
                    {p.receiptNr ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                    {p.feeMonth != null && p.feeYear != null
                      ? `${MONTH_LABELS[p.feeMonth - 1] ?? p.feeMonth} ${p.feeYear}`
                      : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-brand-600">{p.methodLabel ?? "—"}</td>
                  <td className="max-w-[180px] truncate px-4 py-2.5 text-brand-600">
                    {p.premieLabel ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-brand-600">
                    {p.policyNo ?? "—"}
                  </td>
                  <td className="max-w-[200px] truncate px-4 py-2.5 text-brand-500">
                    {p.notes ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
