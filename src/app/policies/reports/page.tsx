import {
  getAnnualMembersPaymentsReport,
  getDependantsOver21Report,
  getPoliciesForAgentReport,
  getPolicyPaidSummaryReport,
  getPolisAgents,
} from "@/lib/data";
import { PolicyReportToolbar } from "@/components/PolicyReportToolbar";
import { formatDate, formatDateShort } from "@/lib/utils";
import { formatMoney, policyStatusLabel } from "@/lib/schema";
import Link from "next/link";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function ReportHeader({
  title,
  period,
}: {
  title: string;
  period?: string | null;
}) {
  return (
    <div className="shrink-0 border-b-2 border-accent-600 bg-white px-6 pb-3 pt-5 text-center">
      <h1 className="font-serif text-2xl font-bold text-brand-800">
        Sweet Victory Funeral Services (Pty) Ltd
      </h1>
      <p className="text-sm font-semibold uppercase tracking-wide text-accent-600">{title}</p>
      {period && <p className="text-xs text-brand-500">{period}</p>}
      <p className="text-[11px] text-brand-400">Generated {formatDate(new Date())}</p>
    </div>
  );
}

function ReportShell({
  header,
  footer,
  children,
}: {
  header: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      {header}
      <div className="min-h-0 flex-1 overflow-auto px-6 pb-4">{children}</div>
      {footer ? (
        <div className="shrink-0 border-t border-brand-300 bg-white px-6 py-3">{footer}</div>
      ) : null}
    </div>
  );
}

function AgentRequired() {
  return (
    <div className="py-16 text-center">
      <p className="font-serif text-xl font-semibold text-accent-700">Select an Agent first!</p>
      <p className="mt-2 text-sm text-brand-500">
        Choose an agent in the toolbar above to run this report.
      </p>
    </div>
  );
}

function moneyCell(n: number) {
  if (!n) return "";
  return formatMoney(n).replace("R ", "");
}

const stickyHead =
  "sticky top-0 z-10 border-y border-brand-300 bg-brand-50 text-brand-600 shadow-sm print:static";

export default async function PolicyReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const report = sp.report ?? "annual";
  const filters = { agentId: sp.agentId, year: sp.year };
  const agents = await getPolisAgents();
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 8 }, (_, i) => currentYear - i);

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-7xl flex-col px-6 py-6">
      <div className="no-print mb-4 shrink-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">Policies</p>
        <h1 className="font-serif text-3xl font-bold text-brand-800">Policy Reports</h1>
        <p className="mt-1 text-sm text-brand-400">
          Print-ready POLIS reports. Open print preview, then print or save as PDF.
        </p>
      </div>

      <div className="no-print mb-4 shrink-0">
        <Suspense fallback={<p className="text-sm text-brand-400">Loading filters…</p>}>
          <PolicyReportToolbar agents={agents} years={years} />
        </Suspense>
      </div>

      <div className="print-container flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-brand-100 bg-white shadow-card">
        {report === "annual" && <AnnualReport filters={filters} />}
        {report === "policies" && <PoliciesReport filters={filters} />}
        {report === "paid" && <PaidSummaryReport filters={filters} />}
        {report === "over21" && <Over21Report filters={filters} />}
      </div>
    </div>
  );
}

async function AnnualReport({
  filters,
}: {
  filters: { agentId?: string; year?: string };
}) {
  const data = await getAnnualMembersPaymentsReport(filters);
  if (data.requiresAgent) return <AgentRequired />;

  return (
    <ReportShell
      header={
        <ReportHeader
          title="Annual Members Payments"
          period={`Agent: ${data.agentLabel} · Year ${data.year}`}
        />
      }
      footer={
        <div className="flex justify-end text-sm font-bold text-brand-800">
          Members: {data.rows.length} · Year total:{" "}
          {formatMoney(data.rows.reduce((s, r) => s + r.yearTotal, 0))}
        </div>
      }
    >
      <table className="w-full border-collapse text-left text-[10px]">
        <thead className={stickyHead}>
          <tr>
            <th className="bg-brand-50 px-1.5 py-2 font-semibold">Insured</th>
            <th className="bg-brand-50 px-1.5 py-2 font-semibold">Policy #</th>
            <th className="bg-brand-50 px-1.5 py-2 font-semibold">Premie</th>
            {MONTHS.map((m) => (
              <th key={m} className="bg-brand-50 px-1 py-2 text-right font-semibold">
                {m}
              </th>
            ))}
            <th className="bg-brand-50 px-1.5 py-2 text-right font-semibold">Total</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={r.id} className="border-b border-brand-100">
              <td className="max-w-[140px] truncate px-1.5 py-1 font-medium text-brand-800">
                <Link href={`/policies/${r.id}`} className="hover:text-accent-600 hover:underline">
                  {r.insured}
                </Link>
              </td>
              <td className="whitespace-nowrap px-1.5 py-1 font-mono text-amber-800">
                {r.policyNo}
              </td>
              <td className="max-w-[120px] truncate px-1.5 py-1 text-brand-600">{r.premieLabel}</td>
              {r.months.map((amt, i) => (
                <td key={i} className="whitespace-nowrap px-1 py-1 text-right tabular-nums">
                  {moneyCell(amt)}
                </td>
              ))}
              <td className="whitespace-nowrap px-1.5 py-1 text-right font-semibold tabular-nums">
                {moneyCell(r.yearTotal)}
              </td>
            </tr>
          ))}
          {data.rows.length === 0 && (
            <tr>
              <td colSpan={16} className="px-2 py-8 text-center text-brand-400">
                No members for this agent.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </ReportShell>
  );
}

async function PoliciesReport({
  filters,
}: {
  filters: { agentId?: string; year?: string };
}) {
  const data = await getPoliciesForAgentReport(filters);
  if (data.requiresAgent) return <AgentRequired />;

  return (
    <ReportShell
      header={<ReportHeader title="Policies for Agent" period={`Agent: ${data.agentLabel}`} />}
      footer={<div className="text-right text-sm font-bold">Total members: {data.rows.length}</div>}
    >
      <table className="w-full border-collapse text-left text-xs">
        <thead className={stickyHead}>
          <tr>
            <th className="bg-brand-50 px-2 py-2 font-semibold">SVF Pol#</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Insured</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Agent Pol#</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">ID #</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Entry</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Cover Start</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Status</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Flags</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={r.id} className="border-b border-brand-100">
              <td className="px-2 py-1.5 font-mono font-semibold text-amber-800">
                <Link href={`/policies/${r.id}`} className="hover:underline">
                  {r.svfPolNr ?? "—"}
                </Link>
              </td>
              <td className="px-2 py-1.5 font-medium text-brand-800">{r.insured}</td>
              <td className="px-2 py-1.5 font-mono text-brand-600">{r.agentPolNr ?? "—"}</td>
              <td className="px-2 py-1.5 font-mono text-xs">{r.idNr ?? "—"}</td>
              <td className="px-2 py-1.5">{formatDateShort(r.entryDate)}</td>
              <td className="px-2 py-1.5">{formatDateShort(r.coverStart)}</td>
              <td className="px-2 py-1.5">{policyStatusLabel(r.status)}</td>
              <td className="px-2 py-1.5 text-brand-600">
                {[
                  r.deceased ? "Deceased" : null,
                  r.premPaid ? "Prem paid" : null,
                  r.lapsed ? "Lapsed" : null,
                ]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </td>
            </tr>
          ))}
          {data.rows.length === 0 && (
            <tr>
              <td colSpan={8} className="px-2 py-8 text-center text-brand-400">
                No policies for this agent.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </ReportShell>
  );
}

async function PaidSummaryReport({
  filters,
}: {
  filters: { agentId?: string; year?: string };
}) {
  const data = await getPolicyPaidSummaryReport(filters);
  if (data.requiresAgent) return <AgentRequired />;
  const s = data.summary!;

  return (
    <ReportShell
      header={
        <>
          <ReportHeader title="Policy Paid Summary" period={`Agent: ${data.agentLabel}`} />
          <div className="shrink-0 grid grid-cols-2 gap-3 border-b border-brand-100 bg-white px-6 py-4 sm:grid-cols-5">
            {[
              { label: "Total", value: s.total },
              { label: "Prem paid", value: s.paid },
              { label: "Unpaid", value: s.unpaid },
              { label: "Lapsed", value: s.lapsed },
              { label: "Deceased", value: s.deceased },
            ].map((c) => (
              <div
                key={c.label}
                className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2 text-center"
              >
                <div className="text-[10px] font-semibold uppercase text-brand-400">{c.label}</div>
                <div className="font-serif text-2xl font-bold text-brand-800">{c.value}</div>
              </div>
            ))}
          </div>
        </>
      }
    >
      <table className="w-full border-collapse text-left text-xs">
        <thead className={stickyHead}>
          <tr>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Policy #</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Insured</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Status</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Prem paid</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Lapsed</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Deceased</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={r.id} className="border-b border-brand-100">
              <td className="px-2 py-1.5 font-mono text-amber-800">
                <Link href={`/policies/${r.id}`} className="hover:underline">
                  {r.policyNo}
                </Link>
              </td>
              <td className="px-2 py-1.5 font-medium">{r.insured}</td>
              <td className="px-2 py-1.5">{policyStatusLabel(r.status)}</td>
              <td className="px-2 py-1.5">{r.premPaid ? "Yes" : "No"}</td>
              <td className="px-2 py-1.5">{r.lapsed ? "Yes" : "No"}</td>
              <td className="px-2 py-1.5">{r.deceased ? "Yes" : "No"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ReportShell>
  );
}

async function Over21Report({
  filters,
}: {
  filters: { agentId?: string; year?: string };
}) {
  const data = await getDependantsOver21Report(filters);

  return (
    <ReportShell
      header={
        <ReportHeader
          title="Dependants Over 21"
          period={data.agentLabel ? `Agent: ${data.agentLabel}` : "All agents"}
        />
      }
      footer={<div className="text-right text-sm font-bold">Total: {data.rows.length}</div>}
    >
      <table className="w-full border-collapse text-left text-xs">
        <thead className={stickyHead}>
          <tr>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Policy #</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Main member</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Dependant</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">ID #</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Age</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Agent</th>
            <th className="bg-brand-50 px-2 py-2 font-semibold">Notes</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={r.id} className="border-b border-brand-100">
              <td className="px-2 py-1.5 font-mono text-amber-800">{r.policyNo}</td>
              <td className="px-2 py-1.5 font-medium text-brand-800">{r.mainMember}</td>
              <td className="px-2 py-1.5">{r.dependant}</td>
              <td className="px-2 py-1.5 font-mono text-[11px]">{r.dependantId ?? "—"}</td>
              <td className="px-2 py-1.5">{r.age ?? "—"}</td>
              <td className="px-2 py-1.5 text-brand-600">{r.agentLabel ?? "—"}</td>
              <td className="max-w-[160px] truncate px-2 py-1.5 text-brand-500">{r.notes ?? "—"}</td>
            </tr>
          ))}
          {data.rows.length === 0 && (
            <tr>
              <td colSpan={7} className="px-2 py-8 text-center text-brand-400">
                No dependants over 21 for this filter.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </ReportShell>
  );
}
