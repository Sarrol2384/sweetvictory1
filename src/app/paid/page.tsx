import Link from "next/link";
import { getDeceasedList } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { PaidToggle } from "@/components/PaidToggle";
import { StatusBadge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function PaidStatusPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const showUnpaidOnly = sp.filter !== "all";
  const rows = await getDeceasedList(
    showUnpaidOnly ? { status: "ALL", paid: "false" } : { status: "ALL" },
  );

  const unpaidCount = rows.filter((r) => !r.paid).length;

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="mb-4 flex shrink-0 flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-brand-800">Update Paid Status</h1>
          <p className="mt-1 text-sm text-brand-400">
            {unpaidCount} unpaid of {rows.length} records shown
          </p>
        </div>
        <div className="flex gap-2 text-sm">
          <Link
            href="/paid"
            className={`rounded-lg px-3 py-2 font-medium ${showUnpaidOnly ? "bg-accent-500 text-white" : "bg-brand-100 text-brand-700"}`}
          >
            Unpaid only
          </Link>
          <Link
            href="/paid?filter=all"
            className={`rounded-lg px-3 py-2 font-medium ${!showUnpaidOnly ? "bg-accent-500 text-white" : "bg-brand-100 text-brand-700"}`}
          >
            All records
          </Link>
        </div>
      </header>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0">
          <CardHeader title="Payment status" subtitle="Click to toggle paid / unpaid" />
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-brand-100 bg-brand-50 text-xs uppercase text-brand-500 shadow-sm">
              <tr>
                <th className="bg-brand-50 px-4 py-3">Tag</th>
                <th className="bg-brand-50 px-4 py-3">Name</th>
                <th className="bg-brand-50 px-4 py-3">Undertaker</th>
                <th className="bg-brand-50 px-4 py-3">Status</th>
                <th className="bg-brand-50 px-4 py-3">Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100 bg-white">
              {rows.map((d) => (
                <tr key={d.id} className="hover:bg-brand-50">
                  <td className="px-4 py-3 font-mono font-bold text-amber-800">{d.tagNo}</td>
                  <td className="px-4 py-3">
                    <Link href={`/deceased/${d.id}`} className="font-medium hover:underline">
                      {d.fullNames}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-brand-600">{d.responsibleUndertaker ?? "-"}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={d.status} />
                  </td>
                  <td className="px-4 py-3">
                    <PaidToggle deceasedId={d.id} paid={d.paid} />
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
