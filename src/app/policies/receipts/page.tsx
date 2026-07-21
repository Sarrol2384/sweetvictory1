import Link from "next/link";
import { getRecentReceipts } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { formatMoney, MONTH_LABELS } from "@/lib/schema";
import { formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ReceiptsHubPage() {
  const rows = await getRecentReceipts(100);

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="mb-4 flex shrink-0 flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">Policies</p>
          <h1 className="font-serif text-3xl font-bold text-brand-800">Receipts &amp; Payments</h1>
          <p className="mt-1 text-sm text-brand-400">
            Recent receipts across all members. Open a member to add fees or create a receipt.
          </p>
        </div>
        <div className="flex gap-2">
          <LinkButton href="/policies/search" variant="outline">
            Find member
          </LinkButton>
          <LinkButton href="/policies" variant="outline">
            Members hub
          </LinkButton>
        </div>
      </header>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0">
          <CardHeader title="Recent receipts" subtitle={`${rows.length} latest records`} />
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-brand-100 bg-stone-50 text-xs uppercase tracking-wide text-brand-500 shadow-sm">
              <tr>
                <th className="bg-stone-50 px-4 py-3">Date</th>
                <th className="bg-stone-50 px-4 py-3">Member</th>
                <th className="bg-stone-50 px-4 py-3">Pol #</th>
                <th className="bg-stone-50 px-4 py-3">Amount</th>
                <th className="bg-stone-50 px-4 py-3">Receipt</th>
                <th className="bg-stone-50 px-4 py-3">Period</th>
                <th className="bg-stone-50 px-4 py-3">Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100 bg-white">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-brand-400">
                    No receipts yet.
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-brand-50/70">
                  <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                    {formatDateShort(r.paymentDate)}
                  </td>
                  <td className="px-4 py-2.5">
                    {r.policyHolderId ? (
                      <Link
                        href={`/policies/${r.policyHolderId}/payments`}
                        className="font-medium text-brand-800 hover:underline"
                      >
                        {r.memberName}
                      </Link>
                    ) : (
                      r.memberName
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-amber-800">
                    {r.polNr ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-medium">
                    {formatMoney(r.amount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs">
                    {r.receiptNr ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                    {r.feeMonth != null && r.feeYear != null
                      ? `${MONTH_LABELS[r.feeMonth - 1] ?? r.feeMonth} ${r.feeYear}`
                      : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-brand-600">{r.methodLabel ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
