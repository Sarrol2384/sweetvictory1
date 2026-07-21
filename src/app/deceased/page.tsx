import Link from "next/link";
import { getDeceasedList, getLookups, type DeceasedFilters } from "@/lib/data";
import { Card } from "@/components/ui/Card";
import { StatusBadge, Badge } from "@/components/ui/Badge";
import { PaidToggle } from "@/components/PaidToggle";
import { LinkButton } from "@/components/ui/Button";
import { RegisterFilters } from "@/components/RegisterFilters";
import { formatDateShort, daysBetween, GENDER_LABELS } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const filters: DeceasedFilters = {
    q: sp.q,
    status: (sp.status as DeceasedFilters["status"]) ?? "IN_FRIDGE",
    undertaker: sp.undertaker,
    agent: sp.agent,
    paid: (sp.paid as DeceasedFilters["paid"]) ?? "ALL",
  };

  const [rows, lookups] = await Promise.all([getDeceasedList(filters), getLookups()]);

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="mb-4 flex shrink-0 flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-brand-800">Mortuary Register</h1>
          <p className="mt-1 text-sm text-brand-400">
            {rows.length} record{rows.length === 1 ? "" : "s"} &middot; Sweet Victory Funeral Services
          </p>
        </div>
        <LinkButton href="/deceased/new" variant="accent">
          + Capture New
        </LinkButton>
      </header>

      <Card className="mb-4 shrink-0 p-4">
        <RegisterFilters undertakers={lookups.undertakers} agents={lookups.agents} />
      </Card>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-brand-100 bg-brand-50 text-xs uppercase tracking-wide text-brand-500 shadow-sm">
              <tr>
                <th className="bg-brand-50 px-4 py-3 font-semibold">Tag</th>
                <th className="bg-brand-50 px-4 py-3 font-semibold">Deceased Name</th>
                <th className="bg-brand-50 px-4 py-3 font-semibold">Gender</th>
                <th className="bg-brand-50 px-4 py-3 font-semibold">Undertaker</th>
                <th className="bg-brand-50 px-4 py-3 font-semibold">Booked In</th>
                <th className="bg-brand-50 px-4 py-3 font-semibold">Days In</th>
                <th className="bg-brand-50 px-4 py-3 font-semibold">Shelf</th>
                <th className="bg-brand-50 px-4 py-3 font-semibold">Paid</th>
                <th className="bg-brand-50 px-4 py-3 font-semibold">Status</th>
                <th className="bg-brand-50 px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100 bg-white">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-brand-400">
                    No records match these filters.
                  </td>
                </tr>
              )}
              {rows.map((d) => {
                const days =
                  d.status === "BOOKED_OUT"
                    ? d.bookOut?.daysIn ?? daysBetween(d.bookedInDate, d.bookOut?.bookedOutOn)
                    : daysBetween(d.bookedInDate);
                return (
                  <tr key={d.id} className="transition hover:bg-brand-50">
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 font-mono text-xs font-bold text-amber-800">
                        {d.tagNo}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/deceased/${d.id}`}
                        className="font-medium text-brand-800 hover:text-accent-600 hover:underline"
                      >
                        {d.fullNames}
                      </Link>
                      {d.cremationOnly && (
                        <Badge tone="purple" className="ml-2">
                          Cremation
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-brand-600">{GENDER_LABELS[d.gender]}</td>
                    <td className="px-4 py-3 text-brand-600">{d.responsibleUndertaker ?? "-"}</td>
                    <td className="px-4 py-3 text-brand-600">{formatDateShort(d.bookedInDate)}</td>
                    <td className="px-4 py-3 text-brand-600">{days ?? "-"}</td>
                    <td className="px-4 py-3 text-brand-600">{d.shelfNr ?? "-"}</td>
                    <td className="px-4 py-3">
                      <PaidToggle deceasedId={d.id} paid={d.paid} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {d.status === "IN_FRIDGE" ? (
                        <Link
                          href={`/book-out/${d.id}`}
                          className="text-xs font-semibold text-accent-600 hover:underline"
                        >
                          Book Out
                        </Link>
                      ) : (
                        <Link
                          href={`/deceased/${d.id}`}
                          className="text-xs font-semibold text-brand-500 hover:underline"
                        >
                          View
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
