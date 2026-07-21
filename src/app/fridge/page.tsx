import Link from "next/link";
import { getFridgeChecks } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function FridgeChecksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() || undefined;
  const from = sp.from || undefined;
  const to = sp.to || undefined;

  const { rows, total } = await getFridgeChecks({ q, from, to });

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Fridge Check History</h1>
        <p className="mt-1 text-sm text-brand-400">
          Imported fridge audits from Access ({total.toLocaleString()} matching
          {total > rows.length ? `, showing latest ${rows.length}` : ""}).
        </p>
      </header>

      <Card className="mb-4 shrink-0 p-4">
        <form className="flex flex-wrap items-end gap-3" method="get">
          <div className="min-w-[180px] flex-1">
            <label className="mb-1 block text-xs font-medium text-brand-500" htmlFor="q">
              Search tag / name / undertaker
            </label>
            <Input id="q" name="q" defaultValue={q ?? ""} placeholder="e.g. 7201 or Seacrest" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-500" htmlFor="from">
              From
            </label>
            <Input id="from" name="from" type="date" defaultValue={from ?? ""} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-500" htmlFor="to">
              To
            </label>
            <Input id="to" name="to" type="date" defaultValue={to ?? ""} />
          </div>
          <Button type="submit" variant="accent">
            Filter
          </Button>
          {(q || from || to) && (
            <Link href="/fridge" className="text-sm font-medium text-brand-600 hover:underline">
              Clear
            </Link>
          )}
        </form>
      </Card>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0">
          <CardHeader title="Checks" subtitle={`${rows.length} rows on this page`} />
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-brand-100 bg-stone-50 text-xs uppercase tracking-wide text-brand-500 shadow-sm">
              <tr>
                <th className="bg-stone-50 px-4 py-3">Done</th>
                <th className="bg-stone-50 px-4 py-3">Tag</th>
                <th className="bg-stone-50 px-4 py-3">Deceased</th>
                <th className="bg-stone-50 px-4 py-3">Undertaker</th>
                <th className="bg-stone-50 px-4 py-3">Date in</th>
                <th className="bg-stone-50 px-4 py-3">Days</th>
                <th className="bg-stone-50 px-4 py-3">Shelf</th>
                <th className="bg-stone-50 px-4 py-3">By</th>
                <th className="bg-stone-50 px-4 py-3">Crem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100 bg-white">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-brand-400">
                    No fridge checks found. Import Access data if the table is empty.
                  </td>
                </tr>
              )}
              {rows.map((r) => {
                const name = r.deceased?.fullNames ?? r.deceasedName ?? "—";
                const tagHref = r.deceased?.id ? `/deceased/${r.deceased.id}` : null;
                return (
                  <tr key={r.id} className="hover:bg-brand-50/60">
                    <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                      {formatDateShort(r.doneOn)}
                      {r.doneTime ? (
                        <span className="ml-1 text-xs text-brand-400">{r.doneTime}</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-amber-800">
                      {tagHref ? (
                        <Link href={tagHref} className="hover:underline">
                          {r.tagNo}
                        </Link>
                      ) : (
                        r.tagNo
                      )}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-2.5 text-brand-800">
                      {tagHref ? (
                        <Link href={tagHref} className="hover:underline">
                          {name}
                        </Link>
                      ) : (
                        name
                      )}
                    </td>
                    <td className="max-w-[180px] truncate px-4 py-2.5 text-brand-600">
                      {r.undertaker ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                      {formatDateShort(r.dateIn)}
                    </td>
                    <td className="px-4 py-2.5 text-brand-700">{r.daysIn ?? "—"}</td>
                    <td className="px-4 py-2.5 font-mono text-brand-700">{r.rak ?? "—"}</td>
                    <td className="px-4 py-2.5 text-brand-600">{r.doneBy ?? "—"}</td>
                    <td className="px-4 py-2.5">{r.cremate ? "Yes" : "—"}</td>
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
