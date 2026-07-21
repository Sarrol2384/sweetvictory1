import {
  getFridgeRegister,
  getBookedOutInPeriod,
  getFuneralList,
  getCollectedByReport,
  getLookups,
  type ReportFilters,
} from "@/lib/data";
import { ReportToolbar } from "@/components/ReportToolbar";
import { formatDate, formatDateShort, daysBetween, GENDER_LABELS } from "@/lib/utils";

export const dynamic = "force-dynamic";

function ReportHeader({ title, period }: { title: string; period?: string }) {
  return (
    <div className="mb-4 border-b-2 border-accent-600 pb-3 text-center">
      <h1 className="font-serif text-2xl font-bold text-brand-800">
        Sweet Victory Funeral Services (Pty) Ltd
      </h1>
      <p className="text-sm font-semibold uppercase tracking-wide text-accent-600">{title}</p>
      {period && <p className="text-xs text-brand-500">{period}</p>}
      <p className="text-[11px] text-brand-400">Generated {formatDate(new Date())}</p>
    </div>
  );
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const report = sp.report ?? "fridge";
  const filters: ReportFilters = {
    from: sp.from,
    to: sp.to,
    undertaker: sp.undertaker,
    agent: sp.agent,
  };

  const lookups = await getLookups();

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col px-6 py-6">
      <div className="no-print mb-4 shrink-0">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Reports</h1>
        <p className="mt-1 text-sm text-brand-400">
          Branded, print-ready registers. Open print preview, then print or save as PDF.
        </p>
      </div>

      <div className="no-print mb-4 shrink-0">
        <ReportToolbar undertakers={lookups.undertakers} />
      </div>

      <div className="print-container min-h-0 flex-1 overflow-auto rounded-xl border border-brand-100 bg-white p-6 shadow-card">
        {report === "fridge" && <FridgeReport filters={filters} />}
        {report === "bookedout" && <BookedOutReport filters={filters} />}
        {report === "funeral" && <FuneralReport filters={filters} />}
        {report === "collected" && <CollectedByReport filters={filters} />}
      </div>
    </div>
  );
}

async function FridgeReport({ filters }: { filters: ReportFilters }) {
  const rows = await getFridgeRegister(filters);

  return (
    <>
      <ReportHeader
        title="Mortuary Register — Current Fridge List"
        period={filters.undertaker ? `Undertaker: ${filters.undertaker}` : "All undertakers"}
      />
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-y border-brand-300 bg-brand-50 text-brand-600">
            <th className="px-2 py-2 font-semibold">Tag</th>
            <th className="px-2 py-2 font-semibold">Deceased Name</th>
            <th className="px-2 py-2 font-semibold">Gender</th>
            <th className="px-2 py-2 font-semibold">Responsible Undertaker</th>
            <th className="px-2 py-2 font-semibold">Booked In</th>
            <th className="px-2 py-2 font-semibold">Days In</th>
            <th className="px-2 py-2 font-semibold">Shelf</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.id} className="border-b border-brand-100">
              <td className="px-2 py-1.5 font-mono font-semibold text-amber-700">{d.tagNo}</td>
              <td className="px-2 py-1.5 font-medium text-brand-800">{d.fullNames}</td>
              <td className="px-2 py-1.5">{GENDER_LABELS[d.gender]}</td>
              <td className="px-2 py-1.5">{d.responsibleUndertaker ?? "-"}</td>
              <td className="px-2 py-1.5">{formatDateShort(d.bookedInDate)}</td>
              <td className="px-2 py-1.5">{daysBetween(d.bookedInDate) ?? "-"}</td>
              <td className="px-2 py-1.5">{d.shelfNr ?? "-"}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="px-2 py-8 text-center text-brand-400">
                No bodies currently in the fridge for this filter.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <div className="mt-4 flex justify-end border-t border-brand-300 pt-2 text-sm font-bold text-brand-800">
        Total Bodies in Fridge: {rows.length}
      </div>
    </>
  );
}

async function BookedOutReport({ filters }: { filters: ReportFilters }) {
  const rows = await getBookedOutInPeriod(filters);

  // Group by day (booked out date)
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = r.bookedOutOn ? formatDate(r.bookedOutOn) : "Unknown date";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }

  const periodLabel =
    filters.from || filters.to
      ? `Period: ${filters.from ? formatDateShort(filters.from) : "start"} to ${
          filters.to ? formatDateShort(filters.to) : "today"
        }`
      : "All booked-out records";

  return (
    <>
      <ReportHeader title="Register of Bodies Booked Out During the Period" period={periodLabel} />

      {rows.length === 0 && (
        <p className="py-8 text-center text-sm text-brand-400">
          No bodies were booked out in this period.
        </p>
      )}

      {Array.from(groups.entries()).map(([day, items]) => (
        <div key={day} className="mb-5">
          <div className="flex items-center justify-between border-b border-accent-300 bg-accent-50 px-3 py-1.5">
            <span className="font-serif text-sm font-bold text-accent-700">{day}</span>
            <span className="text-xs font-semibold text-brand-600">
              Daily Total: {items.length}
            </span>
          </div>
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-brand-200 text-brand-500">
                <th className="px-2 py-1.5 font-semibold">Tag</th>
                <th className="px-2 py-1.5 font-semibold">Deceased Name</th>
                <th className="px-2 py-1.5 font-semibold">Undertaker</th>
                <th className="px-2 py-1.5 font-semibold">Gender</th>
                <th className="px-2 py-1.5 font-semibold">Booked In</th>
                <th className="px-2 py-1.5 font-semibold">Booked Out</th>
                <th className="px-2 py-1.5 font-semibold">Days In</th>
                <th className="px-2 py-1.5 font-semibold">Vehicle</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} className="border-b border-brand-100">
                  <td className="px-2 py-1.5 font-mono font-semibold text-amber-700">
                    {r.deceased.tagNo}
                  </td>
                  <td className="px-2 py-1.5 font-medium text-brand-800">{r.deceased.fullNames}</td>
                  <td className="px-2 py-1.5">{r.companyUndertaker ?? "-"}</td>
                  <td className="px-2 py-1.5">{GENDER_LABELS[r.deceased.gender]}</td>
                  <td className="px-2 py-1.5">{formatDateShort(r.bookedInOn)}</td>
                  <td className="px-2 py-1.5">{formatDateShort(r.bookedOutOn)}</td>
                  <td className="px-2 py-1.5">{r.daysIn ?? "-"}</td>
                  <td className="px-2 py-1.5">{r.vehicleRegNr ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {rows.length > 0 && (
        <div className="mt-4 flex justify-end border-t-2 border-accent-600 pt-2 text-sm font-bold text-brand-800">
          Total Booked Out in Period: {rows.length}
        </div>
      )}
    </>
  );
}

async function FuneralReport({ filters }: { filters: ReportFilters }) {
  const rows = await getFuneralList(filters);
  const periodLabel =
    filters.from || filters.to
      ? `Period: ${filters.from ? formatDateShort(filters.from) : "start"} to ${
          filters.to ? formatDateShort(filters.to) : "end"
        }`
      : "All scheduled funerals";

  return (
    <>
      <ReportHeader title="Funeral Lists" period={periodLabel} />
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-y border-brand-300 bg-brand-50 text-brand-600">
            <th className="px-2 py-2 font-semibold">Funeral Date</th>
            <th className="px-2 py-2 font-semibold">Tag</th>
            <th className="px-2 py-2 font-semibold">Deceased Name</th>
            <th className="px-2 py-2 font-semibold">Undertaker</th>
            <th className="px-2 py-2 font-semibold">Agent</th>
            <th className="px-2 py-2 font-semibold">Paid</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.id} className="border-b border-brand-100">
              <td className="px-2 py-1.5">{formatDateShort(d.funeralDate)}</td>
              <td className="px-2 py-1.5 font-mono font-semibold text-amber-700">{d.tagNo}</td>
              <td className="px-2 py-1.5 font-medium">{d.fullNames}</td>
              <td className="px-2 py-1.5">{d.responsibleUndertaker ?? "-"}</td>
              <td className="px-2 py-1.5">{d.agent ?? "-"}</td>
              <td className="px-2 py-1.5">{d.paid ? "Yes" : "No"}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="px-2 py-8 text-center text-brand-400">
                No funerals scheduled. Set a funeral date on deceased records.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <div className="mt-4 text-right text-sm font-bold">Total: {rows.length}</div>
    </>
  );
}

async function CollectedByReport({ filters }: { filters: ReportFilters }) {
  const rows = await getCollectedByReport(filters);
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = r.removalDoneBy ?? "Unknown";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }

  const periodLabel =
    filters.from || filters.to
      ? `Booked in: ${filters.from ? formatDateShort(filters.from) : "start"} to ${
          filters.to ? formatDateShort(filters.to) : "today"
        }`
      : "All bodies booked in";

  return (
    <>
      <ReportHeader title="Collected By Lists" period={periodLabel} />
      {Array.from(groups.entries()).map(([collector, items]) => (
        <div key={collector} className="mb-5">
          <div className="border-b border-accent-300 bg-accent-50 px-3 py-1.5 font-serif text-sm font-bold text-accent-700">
            {collector} ({items.length})
          </div>
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="text-brand-500">
                <th className="px-2 py-1.5">Tag</th>
                <th className="px-2 py-1.5">Name</th>
                <th className="px-2 py-1.5">Collect Place</th>
                <th className="px-2 py-1.5">Booked In</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id} className="border-b border-brand-100">
                  <td className="px-2 py-1.5 font-mono text-amber-700">{d.tagNo}</td>
                  <td className="px-2 py-1.5">{d.fullNames}</td>
                  <td className="px-2 py-1.5">{d.collectPlace ?? "-"}</td>
                  <td className="px-2 py-1.5">{formatDateShort(d.bookedInDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {rows.length === 0 && (
        <p className="py-8 text-center text-sm text-brand-400">No records for this period.</p>
      )}
    </>
  );
}
