import Link from "next/link";
import { Suspense } from "react";
import { getInvoices } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { InvoiceFilters } from "@/components/InvoiceFilters";
import { formatMoney } from "@/lib/schema";
import { formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const data = await getInvoices({ q: sp.q, page });

  const qs = new URLSearchParams();
  if (sp.q) qs.set("q", sp.q);
  const baseQs = qs.toString();

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="mb-4 flex shrink-0 flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">Billing</p>
          <h1 className="font-serif text-3xl font-bold text-brand-800">Invoices</h1>
          <p className="mt-1 text-sm text-brand-400">
            Mortuary service invoices linked to deceased tags ({data.total.toLocaleString()} total).
          </p>
        </div>
        <LinkButton href="/invoices/new" variant="accent">
          + New invoice
        </LinkButton>
      </header>

      <Card className="mb-4 shrink-0 p-4">
        <Suspense fallback={<p className="text-sm text-brand-400">Loading…</p>}>
          <InvoiceFilters />
        </Suspense>
      </Card>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0">
          <CardHeader
            title="Invoice list"
            subtitle={`Page ${data.page} of ${data.pageCount}`}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-brand-100 bg-stone-50 text-xs uppercase tracking-wide text-brand-500 shadow-sm">
              <tr>
                <th className="bg-stone-50 px-4 py-3">Inv #</th>
                <th className="bg-stone-50 px-4 py-3">Date</th>
                <th className="bg-stone-50 px-4 py-3">Tag</th>
                <th className="bg-stone-50 px-4 py-3">Deceased</th>
                <th className="bg-stone-50 px-4 py-3">Customer</th>
                <th className="bg-stone-50 px-4 py-3">Lines</th>
                <th className="bg-stone-50 px-4 py-3">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100 bg-white">
              {data.rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-brand-400">
                    No invoices found.
                  </td>
                </tr>
              )}
              {data.rows.map((r) => (
                <tr key={r.id} className="hover:bg-brand-50/70">
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold text-amber-800">
                    <Link href={`/invoices/${r.id}`} className="hover:underline">
                      {r.accessId}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                    {formatDateShort(r.invoiceDate)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-brand-700">
                    {r.deceasedId ? (
                      <Link href={`/deceased/${r.deceasedId}`} className="hover:underline">
                        {r.tagNo ?? "—"}
                      </Link>
                    ) : (
                      (r.tagNo ?? "—")
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    {r.deceasedId ? (
                      <Link
                        href={`/invoices/${r.id}`}
                        className="font-medium text-brand-800 hover:underline"
                      >
                        {r.deceasedName ?? "—"}
                      </Link>
                    ) : (
                      (r.deceasedName ?? "—")
                    )}
                  </td>
                  <td className="max-w-[180px] truncate px-4 py-2.5 text-brand-600">
                    {r.customerLabel ?? "—"}
                  </td>
                  <td className="px-4 py-2.5 text-brand-600">{r.lineCount}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-medium text-brand-800">
                    {formatMoney(r.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data.pageCount > 1 && (
          <div className="flex shrink-0 items-center justify-between border-t border-brand-100 px-4 py-3 text-sm">
            {data.page > 1 ? (
              <Link
                href={`/invoices?${baseQs}${baseQs ? "&" : ""}page=${data.page - 1}`}
                className="font-medium text-brand-600 hover:underline"
              >
                ← Previous
              </Link>
            ) : (
              <span />
            )}
            <span className="text-brand-400">
              Page {data.page} / {data.pageCount}
            </span>
            {data.page < data.pageCount ? (
              <Link
                href={`/invoices?${baseQs}${baseQs ? "&" : ""}page=${data.page + 1}`}
                className="font-medium text-brand-600 hover:underline"
              >
                Next →
              </Link>
            ) : (
              <span />
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
