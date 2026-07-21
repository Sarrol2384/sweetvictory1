import Link from "next/link";
import { Suspense } from "react";
import { getPolicyPhoneList } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { PrintButton } from "@/components/PrintButton";
import { PhoneListFilters } from "@/components/PhoneListFilters";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PolicyPhoneListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const data = await getPolicyPhoneList({
    letter: sp.letter,
    agentId: sp.agentId,
  });

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="no-print mb-4 flex shrink-0 flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">Policies</p>
          <h1 className="font-serif text-3xl font-bold text-brand-800">
            Main Members Phone List
          </h1>
          <p className="mt-1 text-sm text-brand-400">
            {data.total.toLocaleString()} member{data.total === 1 ? "" : "s"}
            {data.letter ? ` · surname ${data.letter}` : ""}
            {data.agentId ? " · filtered by agent" : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/policies/search" variant="outline">
            Search member
          </LinkButton>
          <LinkButton href="/policies" variant="outline">
            Close
          </LinkButton>
          <PrintButton />
        </div>
      </header>

      <Card className="no-print mb-4 shrink-0 p-4">
        <Suspense fallback={<p className="text-sm text-brand-400">Loading filters…</p>}>
          <PhoneListFilters agents={data.agents} />
        </Suspense>
      </Card>

      <div className="print-container flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-brand-100 bg-white shadow-card">
        <div className="hidden print:block border-b border-brand-200 px-5 py-4 text-center">
          <h1 className="font-serif text-xl font-bold text-brand-800">
            Sweet Victory Funeral Services (Pty) Ltd
          </h1>
          <p className="text-sm font-semibold uppercase tracking-wide text-accent-600">
            Main Members Phone List
          </p>
          <p className="text-xs text-brand-400">
            {data.letter ? `Surname: ${data.letter}` : "All surnames"}
            {" · "}
            Generated {formatDate(new Date())}
          </p>
        </div>

        <div className="no-print shrink-0">
          <CardHeader
            title="Main Members Phone List"
            subtitle="Click a policy number to open the membership application"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-brand-100 bg-stone-50 text-xs uppercase tracking-wide text-brand-500 shadow-sm print:static">
              <tr>
                <th className="bg-stone-50 px-4 py-3">Pol #</th>
                <th className="bg-stone-50 px-4 py-3">Main member</th>
                <th className="bg-stone-50 px-4 py-3">Surname</th>
                <th className="bg-stone-50 px-4 py-3">Cell</th>
                <th className="bg-stone-50 px-4 py-3">Phone (H)</th>
                <th className="bg-stone-50 px-4 py-3">Address</th>
                <th className="bg-stone-50 px-4 py-3">City</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100 bg-white">
              {data.rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-brand-400">
                    No members for this filter.
                  </td>
                </tr>
              )}
              {data.rows.map((r) => (
                <tr key={r.id} className="hover:bg-brand-50/70">
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold text-amber-800">
                    <Link href={`/policies/${r.id}`} className="hover:underline print:no-underline">
                      {r.polNr}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-brand-800">{r.firstNames ?? "—"}</td>
                  <td className="px-4 py-2.5 font-medium text-brand-800">{r.surname ?? "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                    {r.cellNr ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                    {r.homeTel ?? "—"}
                  </td>
                  <td className="max-w-[220px] truncate px-4 py-2.5 text-brand-600">
                    {r.address ?? "—"}
                  </td>
                  <td className="max-w-[140px] truncate px-4 py-2.5 text-brand-600">
                    {r.city ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
