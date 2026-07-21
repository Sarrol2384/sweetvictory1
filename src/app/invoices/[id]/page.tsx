import Link from "next/link";
import { notFound } from "next/navigation";
import { getInvoice } from "@/lib/data";
import { LinkButton } from "@/components/ui/Button";
import { PrintButton } from "@/components/PrintButton";
import { formatMoney } from "@/lib/schema";
import { formatDate, formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numId = parseInt(id, 10);
  if (isNaN(numId)) notFound();

  const inv = await getInvoice(numId);
  if (!inv) notFound();

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-4xl flex-col px-6 py-6">
      <header className="no-print mb-4 flex shrink-0 flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/invoices" className="text-sm text-brand-400 hover:text-brand-600">
            ← Invoices
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-bold text-brand-800">
            Invoice #{inv.accessId}
          </h1>
          <p className="mt-1 text-sm text-brand-400">
            {formatDateShort(inv.invoiceDate)}
            {inv.deceased ? ` · Tag #${inv.deceased.tagNo} ${inv.deceased.fullNames}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {inv.deceased && (
            <LinkButton href={`/deceased/${inv.deceased.id}`} variant="outline">
              Open deceased
            </LinkButton>
          )}
          <PrintButton />
        </div>
      </header>

      <div className="print-container min-h-0 flex-1 overflow-auto rounded-xl border border-brand-100 bg-white p-6 shadow-card">
        <div className="mb-6 border-b-2 border-accent-600 pb-4 text-center">
          <h2 className="font-serif text-2xl font-bold text-brand-800">
            Sweet Victory Funeral Services (Pty) Ltd
          </h2>
          <p className="text-sm font-semibold uppercase tracking-wide text-accent-600">
            Tax Invoice
          </p>
          <p className="text-xs text-brand-400">Generated {formatDate(new Date())}</p>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="text-xs font-semibold uppercase text-brand-400">Invoice</div>
            <div className="mt-1 text-sm text-brand-800">#{inv.accessId}</div>
            <div className="text-sm text-brand-600">Date: {formatDateShort(inv.invoiceDate)}</div>
            {inv.dueDate && (
              <div className="text-sm text-brand-600">Due: {formatDateShort(inv.dueDate)}</div>
            )}
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-brand-400">Bill to</div>
            <div className="mt-1 text-sm font-medium text-brand-800">
              {inv.customerLabel ?? "—"}
            </div>
            {inv.removalBy && (
              <div className="text-sm text-brand-600">Removal by: {inv.removalBy}</div>
            )}
          </div>
          <div className="sm:col-span-2">
            <div className="text-xs font-semibold uppercase text-brand-400">Deceased</div>
            <div className="mt-1 text-sm text-brand-800">
              {inv.deceased
                ? `Tag #${inv.deceased.tagNo} — ${inv.deceased.fullNames}`
                : inv.tagNo != null
                  ? `Tag #${inv.tagNo}`
                  : "—"}
            </div>
            {inv.deceased?.responsibleUndertaker && (
              <div className="text-sm text-brand-600">
                Undertaker: {inv.deceased.responsibleUndertaker}
              </div>
            )}
          </div>
        </div>

        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-brand-300 bg-brand-50 text-xs uppercase text-brand-600">
              <th className="px-3 py-2">Item / service</th>
              <th className="px-3 py-2 text-right">Qty</th>
              <th className="px-3 py-2 text-right">Unit</th>
              <th className="px-3 py-2 text-right">Disc</th>
              <th className="px-3 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {inv.lines.map((line) => (
              <tr key={line.id} className="border-b border-brand-100">
                <td className="px-3 py-2 text-brand-800">
                  {line.itemLabel}
                  {line.notes && (
                    <div className="text-xs text-brand-400">{line.notes}</div>
                  )}
                </td>
                <td className="px-3 py-2 text-right text-brand-600">{line.quantity ?? "—"}</td>
                <td className="px-3 py-2 text-right text-brand-600">
                  {formatMoney(line.unitPrice)}
                </td>
                <td className="px-3 py-2 text-right text-brand-600">
                  {formatMoney(line.discount)}
                </td>
                <td className="px-3 py-2 text-right font-medium text-brand-800">
                  {formatMoney(line.total)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} className="px-3 py-3 text-right font-semibold text-brand-700">
                Total
              </td>
              <td className="px-3 py-3 text-right font-serif text-lg font-bold text-brand-900">
                {formatMoney(inv.amount)}
              </td>
            </tr>
          </tfoot>
        </table>

        {inv.notes && (
          <div className="mt-6 border-t border-brand-100 pt-4">
            <div className="text-xs font-semibold uppercase text-brand-400">Notes</div>
            <p className="mt-1 whitespace-pre-wrap text-sm text-brand-700">{inv.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}
