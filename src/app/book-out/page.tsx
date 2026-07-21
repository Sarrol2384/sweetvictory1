import Link from "next/link";
import { getDeceasedList } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { daysBetween } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BookOutIndexPage() {
  const rows = await getDeceasedList({ status: "IN_FRIDGE" });

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Book Out Body</h1>
        <p className="mt-1 text-sm text-brand-400">
          Select a body currently in the fridge to record dispatch.
        </p>
      </header>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0">
          <CardHeader
            title="Bodies in Fridge"
            subtitle={`${rows.length} available for book-out`}
          />
        </div>
        <div className="min-h-0 flex-1 divide-y divide-brand-100 overflow-y-auto">
          {rows.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-brand-400">
              No bodies in the fridge. All records are booked out.
            </p>
          )}
          {rows.map((d) => (
            <Link
              key={d.id}
              href={`/book-out/${d.id}`}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition hover:bg-brand-50"
            >
              <div className="flex items-center gap-4">
                <span className="inline-flex h-9 w-14 items-center justify-center rounded-md bg-amber-100 font-mono text-sm font-bold text-amber-800">
                  {d.tagNo}
                </span>
                <div>
                  <div className="font-medium text-brand-800">{d.fullNames}</div>
                  <div className="text-xs text-brand-400">
                    {d.responsibleUndertaker ?? "No undertaker"} &middot; Shelf{" "}
                    {d.shelfNr ?? "-"} &middot; {daysBetween(d.bookedInDate) ?? 0} days in
                  </div>
                </div>
              </div>
              <span className="text-sm font-semibold text-accent-600">Book Out &rarr;</span>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
